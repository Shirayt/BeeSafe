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
  test.each(['he', 'ar'] as const)(
    'writes a draft in %s that the validator accepts, for a topic nobody planned for',
    async (lang) => {
      const service = new UnitGenerationService({ provider: new MockGenerationProvider() });
      const topic = lang === 'he' ? 'מסעדת רובוטים בחלל' : 'مطعم الروبوتات في الفضاء';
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

  test('a timeout followed by a valid answer succeeds on the second attempt', async () => {
    const { provider } = scripted(hangs, valid());
    const result = await new UnitGenerationService({ provider, timeoutMs: 30 }).generate('t', request());
    expect(result.attempts).toBe(2);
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
});
