// Step 10a of docs/phone-catalog.md: the generation service with no model. A scripted provider stands in for every way an
// answer can go wrong; the mock provider is the way it goes right. The service must never return a draft the validator refuses.
import { checkDraftV5, type GenerateUnitRequest, type UnitV5 } from '@beesafe/shared';
import { describe, expect, test, vi } from 'vitest';
import { AppError } from '../../src/errors/app-error.ts';
import { GenerationLimits } from '../../src/generation/limits.ts';
import { MockGenerationProvider, mockUnit } from '../../src/generation/mock-provider.ts';
import type { GenerationInput, GenerationProvider } from '../../src/generation/provider.ts';
import { UnitGenerationService, jsonObjectIn } from '../../src/services/unit-generation.service.ts';

const request = (over: Partial<GenerateUnitRequest> = {}): GenerateUnitRequest => ({
  topic: 'משחקי מחשב עם זרים',
  ageGroup: '13-15',
  lang: 'he',
  ...over,
});

/** A provider that answers each call with the next of `answers` (a text, or a function for an error or a hang) */
function scripted(
  ...answers: (string | ((input: GenerationInput, signal: AbortSignal) => Promise<string>))[]
) {
  const calls: GenerationInput[] = [];
  const provider: GenerationProvider = {
    name: 'scripted',
    complete: (input, { signal }) => {
      calls.push(structuredClone(input));
      const next = answers[Math.min(calls.length - 1, answers.length - 1)];
      return typeof next === 'function' ? next(input, signal) : Promise.resolve(next ?? '');
    },
  };
  return { provider, calls };
}
const hangs = (_input: GenerationInput, signal: AbortSignal) =>
  new Promise<string>((_resolve, reject) => {
    signal.addEventListener('abort', () => {
      reject(new Error('aborted'));
    });
  });
const valid = (over: Partial<GenerateUnitRequest> = {}) => JSON.stringify(mockUnit(request(over)));
const failure = async (promise: Promise<unknown>): Promise<AppError> => {
  const error = await promise.then(
    () => undefined,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(AppError);
  return error as AppError;
};

describe('with the mock provider', () => {
  test.each(['he', 'ar', 'en'] as const)(
    'writes a draft in %s that the validator accepts, for a topic nobody planned for',
    async (lang) => {
      const service = new UnitGenerationService({ provider: new MockGenerationProvider() });
      const topic = {
        he: 'מסעדת רובוטים בחלל',
        ar: 'مطعم الروبوتات في الفضاء',
        en: 'A robot restaurant in space',
      }[lang];
      const result = await service.generate('teacher-1', request({ lang, topic }));
      expect(result.attempts).toBe(1);
      expect(result.provider).toBe('mock');
      expect(result.draft.lang).toBe(lang);
      expect(result.draft.title).toContain(topic);
      expect(checkDraftV5(result.draft)).toMatchObject({ ok: true, problems: [] });
      for (const key of ['id', 'n', 'demo', 'mine', 'rich']) expect(result.draft).not.toHaveProperty(key);
    },
  );

  test('is deterministic, and its four stages have QueenB lines and a story that matches', async () => {
    const service = new UnitGenerationService({
      provider: new MockGenerationProvider(),
      limits: new GenerationLimits({ perTeacher: 99, windowMs: 1000, concurrent: 9 }),
    });
    const first = await service.generate('t', request());
    const second = await service.generate('t', request());
    expect(second.draft).toEqual(first.draft);
    const { s1, s2, s3, s4 } = first.draft;
    expect(s1.hints?.length).toBeGreaterThan(0);
    expect(s2.hints?.length).toBeGreaterThan(0);
    expect(s3.hints?.length).toBeGreaterThan(0);
    expect(s4.hints?.length).toBeGreaterThan(0);
    expect(s3).not.toHaveProperty('opening');
  });

  test('is not an existing production unit', async () => {
    const result = await new UnitGenerationService({ provider: new MockGenerationProvider() }).generate(
      't',
      request({ topic: 'a topic', lang: 'he' }),
    );
    expect(result.draft.s1.brief.title).not.toBe('הטלפון של נועה');
    expect(JSON.stringify(result.draft)).not.toContain('נועה');
  });
});

describe('what goes wrong', () => {
  test('text that is not JSON is asked again, with what to fix, and a later valid answer is used', async () => {
    const { provider, calls } = scripted('I am sorry, here is a story...', '```json\n' + valid() + '\n```');
    const result = await new UnitGenerationService({ provider }).generate('t', request());
    expect(result.attempts).toBe(2);
    expect(calls[1]?.messages.at(-1)?.text).toMatch(/JSON object only/);
    expect(calls[1]?.messages.map(({ role }) => role)).toEqual(['user', 'assistant', 'user']);
  });

  test('an invalid draft is sent back with its problems, by place and code, and is never returned', async () => {
    const broken = { ...mockUnit(request()), s2: { messages: [] }, rich: true } as unknown as UnitV5;
    const { provider, calls } = scripted(JSON.stringify(broken), valid());
    const result = await new UnitGenerationService({ provider }).generate('t', request());
    expect(result.attempts).toBe(2);
    const correction = calls[1]?.messages.at(-1)?.text ?? '';
    expect(correction).toMatch(/s2\.messages: too-few/);
    expect(correction).toMatch(/rich: unknown-field/);
    expect(checkDraftV5(result.draft).ok).toBe(true);
  });

  test('a draft that keeps failing ends in 502 generation_failed with the last problems, after exactly maxAttempts', async () => {
    const broken = JSON.stringify({ ...mockUnit(request()), id: 'stranger', n: 1 });
    const { provider, calls } = scripted(broken);
    const error = await failure(
      new UnitGenerationService({ provider, maxAttempts: 3 }).generate('t', request()),
    );
    expect(calls).toHaveLength(3);
    expect(error).toMatchObject({ status: 502, code: 'generation_failed' });
    expect(error.details).toMatchObject({ attempts: 3, reason: 'invalid' });
    expect(JSON.stringify(error.details)).toContain('unknown-field');
  });

  test('an existing production unit sent back as the draft is refused, not substituted', async () => {
    const { readFileSync } = await import('node:fs');
    const bully = readFileSync(new URL('../../content/he/v5-units/bully.json', import.meta.url), 'utf8');
    const { provider } = scripted(bully);
    const error = await failure(
      new UnitGenerationService({ provider, maxAttempts: 2 }).generate('t', request()),
    );
    expect(error.code).toBe('generation_failed');
  });

  test('a draft in the wrong language, with a link, or with a long number is a policy failure', async () => {
    const wrongLang = valid({ lang: 'ar', topic: 'موضوع' });
    const withLink = JSON.stringify({ ...mockUnit(request()), summary: 'ראו https://example.com עכשיו' });
    const withNumber = JSON.stringify({ ...mockUnit(request()), summary: 'התקשרו אל 0501234567 בכל שעה' });
    for (const [answer, code] of [
      [wrongLang, 'wrong-language'],
      [withLink, 'link'],
      [withNumber, 'long-number'],
    ] as const) {
      const { provider } = scripted(answer);
      const error = await failure(
        new UnitGenerationService({ provider, maxAttempts: 1 }).generate('t', request()),
      );
      expect(error.details).toMatchObject({
        reason: 'policy',
        policy: expect.arrayContaining([expect.objectContaining({ code })]) as unknown,
      });
    }
  });

  test('an answer that is JSON but not an object, or too big, is malformed', async () => {
    expect(jsonObjectIn('[1,2]')).toBeUndefined();
    expect(jsonObjectIn('"text"')).toBeUndefined();
    expect(jsonObjectIn('x'.repeat(700_000))).toBeUndefined();
    expect(jsonObjectIn('Here: {"a":1} done')).toEqual({ a: 1 });
    const { provider } = scripted('[1,2]');
    const error = await failure(
      new UnitGenerationService({ provider, maxAttempts: 2 }).generate('t', request()),
    );
    expect(error.details).toMatchObject({ reason: 'malformed', attempts: 2 });
  });

  test('a provider that throws is 502 and never leaks its message', async () => {
    const { provider } = scripted(() => Promise.reject(new Error('sk-secret-key rejected')));
    const error = await failure(
      new UnitGenerationService({ provider, maxAttempts: 2 }).generate('t', request()),
    );
    expect(error).toMatchObject({ status: 502, code: 'generation_failed' });
    expect(JSON.stringify(error.toBody())).not.toContain('sk-secret');
  });

  test('a provider that never answers is 504 generation_timeout, within the time, even if it ignores the signal', async () => {
    const ignoring = scripted(() => new Promise<string>(() => undefined)).provider;
    for (const provider of [scripted(hangs).provider, ignoring]) {
      const started = Date.now();
      const error = await failure(
        new UnitGenerationService({ provider, maxAttempts: 2, timeoutMs: 30 }).generate('t', request()),
      );
      expect(error).toMatchObject({ status: 504, code: 'generation_timeout' });
      expect(Date.now() - started).toBeLessThan(2000);
    }
  });

  test('a timeout stops the request: no second call, which would be just as slow', async () => {
    const { provider, calls } = scripted(hangs, valid());
    const error = await failure(
      new UnitGenerationService({ provider, timeoutMs: 30 }).generate('t', request()),
    );
    expect(error).toMatchObject({ status: 504, code: 'generation_timeout', details: { attempts: 1 } });
    expect(calls).toHaveLength(1);
  });
});

describe('limits, privacy and the prompt', () => {
  test('a teacher may ask a set number of times in the window, one at a time, and the window moves', async () => {
    let now = new Date('2026-12-20T10:00:00Z');
    const limits = new GenerationLimits({ perTeacher: 2, windowMs: 60_000, concurrent: 5 }, () => now);
    const service = new UnitGenerationService({ provider: new MockGenerationProvider(), limits });
    await service.generate('a', request());
    await service.generate('a', request());
    const error = await failure(service.generate('a', request()));
    expect(error).toMatchObject({ status: 429, code: 'generation_rate_limited' });
    await service.generate('b', request());
    now = new Date(now.getTime() + 61_000);
    await service.generate('a', request());
  });

  test('a second request while one is running is refused, and the slot is freed after a failure', async () => {
    let release: (text: string) => void = () => undefined;
    const slow = scripted(() => new Promise<string>((resolve) => (release = resolve)), valid());
    const service = new UnitGenerationService({
      provider: slow.provider,
      limits: new GenerationLimits({ perTeacher: 99, windowMs: 1000, concurrent: 5 }),
    });
    const first = service.generate('a', request());
    await vi.waitFor(() => {
      expect(slow.calls).toHaveLength(1);
    });
    expect(await failure(service.generate('a', request()))).toMatchObject({ status: 429 });
    release(valid());
    await first;
    await service.generate('a', request());
  });

  test('only the request reaches the provider: no teacher or player id, and the topic only in a labelled block', async () => {
    const { provider, calls } = scripted(valid());
    await new UnitGenerationService({ provider }).generate(
      'player-uuid-123',
      request({ instructions: 'שמות בדויים' }),
    );
    const sent = JSON.stringify(calls);
    expect(sent).not.toContain('player-uuid-123');
    expect(calls[0]?.messages[0]?.text).toContain('<topic>');
    expect(calls[0]?.messages[0]?.text).toContain('<teacher-instructions>');
  });

  test('the log has the provider, outcome and attempts, and never the topic or the draft', async () => {
    const info = vi.fn();
    await new UnitGenerationService({
      provider: new MockGenerationProvider(),
      logger: { info, warn: vi.fn() },
    }).generate('t', request({ topic: 'נושא סודי מאוד' }));
    expect(info).toHaveBeenCalledOnce();
    const logged = JSON.stringify(info.mock.calls);
    expect(logged).toContain('"provider":"mock"');
    expect(logged).not.toContain('סודי');
    expect(logged).not.toContain('title');
  });

  test('a success on a later attempt logs each failed attempt and why, as codes only', async () => {
    const info = vi.fn();
    const missing = mockUnit(request());
    delete missing.s3.warnings[0]?.from;
    const { provider } = scripted(JSON.stringify(missing), valid());
    await new UnitGenerationService({ provider, logger: { info, warn: vi.fn() } }).generate('t', request());
    expect(info).toHaveBeenCalledWith(
      expect.objectContaining({
        outcome: 'ok',
        attempts: 2,
        failedAttempts: ['policy:missing-field@s3.warnings.0.from'],
      }),
      'unit generation',
    );
  });

  test('a failed attempt names at most three places, and never their text', async () => {
    const info = vi.fn();
    const missing = mockUnit(request());
    delete missing.s3.chatName;
    delete missing.s3.groupName;
    for (const warning of missing.s3.warnings) delete warning.from;
    const { provider } = scripted(JSON.stringify(missing), valid());
    await new UnitGenerationService({ provider, logger: { info, warn: vi.fn() } }).generate('t', request());
    expect(info).toHaveBeenCalledWith(
      expect.objectContaining({
        failedAttempts: ['policy:missing-field@s3.chatName,s3.groupName,s3.warnings.0.from'],
      }),
      'unit generation',
    );
  });

  test('a single attempt that fails logs that one failed attempt, and a first-time success logs none', async () => {
    const info = vi.fn();
    const missing = mockUnit(request());
    delete missing.s3.warnings[0]?.from;
    const once = scripted(JSON.stringify(missing));
    await failure(
      new UnitGenerationService({
        provider: once.provider,
        maxAttempts: 1,
        logger: { info, warn: vi.fn() },
      }).generate('t', request()),
    );
    expect(info).toHaveBeenLastCalledWith(
      expect.objectContaining({ attempts: 1, failedAttempts: ['policy:missing-field@s3.warnings.0.from'] }),
      'unit generation',
    );
    await new UnitGenerationService({
      provider: scripted(valid()).provider,
      logger: { info, warn: vi.fn() },
    }).generate('t', request());
    expect(info.mock.lastCall?.[0]).not.toHaveProperty('failedAttempts');
  });
});

describe('cost and time are bounded', () => {
  test('the whole request has a deadline: a provider that always hangs is 504 long before attempts × timeout', async () => {
    const started = Date.now();
    const { provider, calls } = scripted(hangs);
    const error = await failure(
      new UnitGenerationService({ provider, maxAttempts: 3, timeoutMs: 60_000, deadlineMs: 1200 }).generate(
        't',
        request(),
      ),
    );
    expect(error).toMatchObject({ status: 504, code: 'generation_timeout' });
    expect(Date.now() - started).toBeLessThan(2500);
    expect(calls.length).toBeLessThanOrEqual(2);
  });

  test('an attempt that could pass the token budget is not made: the failure is 502 with reason budget', async () => {
    const { provider, calls } = scripted(JSON.stringify({ ...mockUnit(request()), id: 'x' }));
    const error = await failure(
      new UnitGenerationService({
        provider,
        maxAttempts: 3,
        maxOutputTokens: 8000,
        maxTotalTokens: 12_000,
      }).generate('t', request()),
    );
    expect(calls).toHaveLength(1);
    expect(error).toMatchObject({ status: 502, code: 'generation_failed' });
    expect(error.details).toMatchObject({ reason: 'budget', attempts: 1 });
  });

  test('every attempt is told the most its answer may have', async () => {
    const seen: number[] = [];
    const provider: GenerationProvider = {
      name: 'spy',
      complete: (_input, { maxOutputTokens }) => {
        seen.push(maxOutputTokens);
        return Promise.resolve(valid());
      },
    };
    await new UnitGenerationService({ provider, maxOutputTokens: 5000 }).generate('t', request());
    expect(seen).toEqual([5000]);
  });

  test('usage is estimated from the text, or taken as the provider reports it', async () => {
    const estimated = await new UnitGenerationService({ provider: new MockGenerationProvider() }).generate(
      't',
      request(),
    );
    expect(estimated.usage.estimated).toBe(true);
    expect(estimated.usage.inputTokens).toBeGreaterThan(1000);
    expect(estimated.usage.outputTokens).toBeGreaterThan(500);
    const reporting: GenerationProvider = {
      name: 'reporting',
      complete: (_input, { onUsage }) => {
        onUsage?.({ inputTokens: 111, outputTokens: 222 });
        return Promise.resolve(valid());
      },
    };
    const reported = await new UnitGenerationService({ provider: reporting }).generate('t', request());
    expect(reported.usage).toEqual({ inputTokens: 111, outputTokens: 222, estimated: false });
  });

  test('a provider that reports a huge use ends the retries', async () => {
    const costly: GenerationProvider = {
      name: 'costly',
      complete: (_input, { onUsage }) => {
        onUsage?.({ inputTokens: 30_000, outputTokens: 30_000 });
        return Promise.resolve('not json');
      },
    };
    const error = await failure(
      new UnitGenerationService({ provider: costly, maxAttempts: 3 }).generate('t', request()),
    );
    expect(error.details).toMatchObject({ reason: 'budget', attempts: 1 });
  });
});

describe('a moderator on top of the rules', () => {
  test('a draft it refuses is never returned, and its places go back to the provider', async () => {
    const calls: string[][] = [];
    const moderator = {
      check: (texts: { path: string; text: string }[]) => {
        calls.push(texts.map(({ path }) => path));
        return Promise.resolve(calls.length === 1 ? ['s2.messages.0.text'] : []);
      },
    };
    const { provider, calls: asked } = scripted(valid());
    const result = await new UnitGenerationService({ provider, moderator }).generate('t', request());
    expect(result.attempts).toBe(2);
    expect(asked[1]?.messages.at(-1)?.text).toContain('s2.messages.0.text: flagged');
    expect(asked[1]?.messages.at(-1)?.text).toContain('describe the harmful behavior in neutral');
    expect(calls[0]).toContain('title');
    expect(calls[0]).not.toContain('lang');
  });

  test('a moderator outage stops generation after the first draft', async () => {
    const moderator = { check: () => Promise.reject(new Error('down')) };
    const { provider, calls } = scripted(valid());
    const error = await failure(
      new UnitGenerationService({ provider, moderator, maxAttempts: 2 }).generate('t', request()),
    );
    expect(error.details).toMatchObject({ reason: 'moderation_unavailable', attempts: 1 });
    expect(calls).toHaveLength(1);
  });

  test("a moderator that never answers cannot hold the request past its deadline, nor the teacher's place", async () => {
    const signals: AbortSignal[] = [];
    const moderator = {
      check: (_texts: unknown, _lang: unknown, signal: AbortSignal) => {
        signals.push(signal);
        return new Promise<string[]>(() => undefined);
      },
    };
    const limits = new GenerationLimits({ perTeacher: 10, windowMs: 60_000, concurrent: 1 });
    const service = new UnitGenerationService({
      provider: scripted(valid()).provider,
      moderator,
      limits,
      maxAttempts: 3,
      deadlineMs: 1200,
    });
    const started = Date.now();
    const error = await failure(service.generate('t', request()));
    expect(Date.now() - started).toBeLessThan(5000);
    expect([502, 504]).toContain(error.status);
    expect(error.details).toMatchObject({ attempts: 1 });
    /* It was told the time was up */
    expect(signals[0]?.aborted).toBe(true);
    /* The place is free again: the same teacher can ask once more */
    expect(() => {
      limits.acquire('t')();
    }).not.toThrow();
  });

  test('a draft the rules already refuse is not sent to the moderator', async () => {
    const check = vi.fn(() => Promise.resolve([]));
    const withLink = JSON.stringify({ ...mockUnit(request()), summary: 'ראו https://example.org/x' });
    const { provider } = scripted(withLink, valid());
    const result = await new UnitGenerationService({ provider, moderator: { check } }).generate(
      't',
      request(),
    );
    expect(result.attempts).toBe(2);
    expect(check).toHaveBeenCalledTimes(1);
  });
});
