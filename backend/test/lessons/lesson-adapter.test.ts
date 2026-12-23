// The adapter with a scripted fake transport: no model and no network
import { describe, expect, test, vi } from 'vitest';
import type { ModelTransport } from '../../src/generation/model-provider.ts';
import type { AdaptationLimits } from '../../src/lessons/adaptation-config.ts';
import {
  LessonAdapter,
  LessonRequestRejectedError,
  type AdaptLessonRequest,
} from '../../src/lessons/lesson-adapter.ts';
import { selectLessonSections } from '../../src/lessons/select-sections.ts';
import { strangerLesson } from './fixtures.ts';

type Call = Parameters<ModelTransport>[0];
type Reply = Awaited<ReturnType<ModelTransport>>;
type Step = Reply | ((call: Call) => Promise<Reply>);
type Check = NonNullable<ModelTransport['moderator']>['check'];

const MARK = ' קל';
const REQUEST = 'הכיתה שלי משחקת הרבה ברובלוקס';
const selected = (duration: AdaptLessonRequest['duration'] = 10) =>
  selectLessonSections(strangerLesson(), { duration, focusStage: 2 });
const base = { sections: selected(), source: 'base', model: null, promptVersion: null };

const complete = (text: string): Reply => ({
  finish: 'complete',
  text,
  usage: { inputTokens: 100, outputTokens: 50 },
});
/** A valid answer to the call: every section, with a word added at its end */
const good = (call: Call): Promise<Reply> => {
  const { sections } = JSON.parse(call.messages[1]?.content ?? '') as {
    sections: { id: string; text: string }[];
  };
  return Promise.resolve(
    complete(JSON.stringify({ sections: sections.map(({ id, text }) => ({ id, text: text + MARK })) })),
  );
};
const bad = complete('{"sections":[]}');
const hangs = () => new Promise<never>(() => undefined);

/** An adapter whose transport answers each call with the next of `steps`, and then with the last one */
function setUp(
  steps: Step[],
  { check = () => Promise.resolve([]), limits }: { check?: Check; limits?: Partial<AdaptationLimits> } = {},
) {
  const calls: Call[] = [];
  const moderated = vi.fn<Check>(check);
  const send = (call: Call): Promise<Reply> => {
    calls.push({ ...call, messages: structuredClone(call.messages) });
    const step = steps[Math.min(calls.length, steps.length) - 1];
    if (!step) throw new Error('No step');
    return typeof step === 'function' ? step(call) : Promise.resolve(step);
  };
  const info = vi.fn();
  const adapter = new LessonAdapter({
    ai: { transport: Object.assign(send, { moderator: { check: moderated } }), model: 'test-model' },
    logger: { info },
    ...(limits && { limits }),
  });
  const adapt = (over: Partial<AdaptLessonRequest> = {}) =>
    adapter.adapt({
      lesson: strangerLesson(),
      unit: { title: 'הזר', summary: 'סיכום' },
      duration: 10,
      focusStage: 2,
      request: null,
      fresh: true,
      ...over,
    });
  return { adapt, calls, moderated, info };
}

describe('the base text', () => {
  test('is the answer with no model', async () => {
    const adapter = new LessonAdapter({ ai: null });
    const result = await adapter.adapt({
      lesson: strangerLesson(),
      unit: { title: 'הזר', summary: 'סיכום' },
      duration: 10,
      focusStage: 2,
      request: REQUEST,
      fresh: true,
    });
    expect(result).toEqual(base);
  });

  test('is the answer with no request, with no call, unless a fresh one is asked for', async () => {
    const { adapt, calls, moderated } = setUp([good]);
    expect(await adapt({ fresh: false })).toEqual(base);
    expect(calls).toHaveLength(0);
    expect(moderated).not.toHaveBeenCalled();
    expect(await adapt({ fresh: true })).toMatchObject({ source: 'adapted' });
    expect(calls).toHaveLength(1);
  });
});

describe('a good answer', () => {
  test('replaces only the text of the unlocked sections', async () => {
    const { adapt, calls, moderated } = setUp([good]);
    const result = await adapt({ duration: 20 });
    expect(result).toMatchObject({ source: 'adapted', model: 'test-model', promptVersion: 3 });
    expect(result.sections).toEqual(
      selected(20).map((section) => (section.locked ? section : { ...section, text: section.text + MARK })),
    );
    for (const id of ['safety-1', 'teacher-note-1'])
      expect(result.sections.find((section) => section.id === id)).toEqual(
        strangerLesson()
          .sections.filter((section) => section.id === id)
          .map(({ durations: _durations, stage: _stage, ...section }) => section)[0],
      );
    expect(calls).toHaveLength(1);
    expect(calls[0]).toMatchObject({ model: 'test-model', format: 'json', maxOutputTokens: 8000 });
    /* The moderator sees the new texts, and no locked one */
    expect(moderated.mock.calls[0]?.[0]).toEqual(
      result.sections.filter(({ locked }) => !locked).map(({ id, text }) => ({ path: id, text })),
    );
  });

  test('after a bad one is used, and the second call says what was wrong', async () => {
    const { adapt, calls } = setUp([bad, good]);
    expect(await adapt()).toMatchObject({ source: 'adapted' });
    expect(calls).toHaveLength(2);
    expect(calls[1]?.messages.map(({ role }) => role)).toEqual(['system', 'user', 'assistant', 'user']);
    expect(calls[1]?.messages[2]?.content).toBe(bad.text);
    expect(calls[1]?.messages[3]?.content).toContain('practice-stage-2: missing');
  });

  test('after a flagged one is used, and the second call asks to soften the wording', async () => {
    let checks = 0;
    const { adapt, calls } = setUp([good], {
      check: () => {
        checks += 1;
        return Promise.resolve(checks === 1 ? [''] : []);
      },
    });
    expect(await adapt()).toMatchObject({ source: 'adapted' });
    expect(calls).toHaveLength(2);
    expect(calls[1]?.messages[3]?.content).toMatch(/soften/i);
  });
});

describe('a failure gives the base text', () => {
  const throws = () => Promise.reject(new Error('down'));
  const short = { attemptTimeoutMs: 20 };
  test.each<[string, number, string, Step[], Parameters<typeof setUp>[1]?]>([
    ['bad twice', 2, 'problems', [bad]],
    ['not JSON twice', 2, 'problems', [complete('sorry')]],
    ['flagged twice', 2, 'flagged', [good], { check: () => Promise.resolve(['']) }],
    ['truncated twice', 2, 'truncated', [{ finish: 'truncated' }]],
    ['refused', 1, 'refused', [{ finish: 'refused' }]],
    ['a transport error', 1, 'provider', [throws]],
    ['a timeout', 1, 'timeout', [hangs], { limits: short }],
    ['a moderator error', 1, 'moderation_unavailable', [good], { check: throws }],
    [
      'a moderator that hangs',
      1,
      'moderation_unavailable',
      [good],
      { check: hangs, limits: { totalTimeoutMs: 40 } },
    ],
  ])('%s: %i calls, outcome %s', async (_name, count, outcome, steps, options) => {
    const { adapt, calls, info } = setUp(steps, options);
    expect(await adapt()).toEqual(base);
    expect(calls).toHaveLength(count);
    expect(info).toHaveBeenCalledTimes(1);
    expect(info.mock.calls[0]?.[0]).toMatchObject({ outcome, attempts: count });
  });

  test('truncated once is asked again', async () => {
    const { adapt, calls } = setUp([{ finish: 'truncated' }, good]);
    expect(await adapt()).toMatchObject({ source: 'adapted' });
    expect(calls).toHaveLength(2);
  });
});

describe("the caller's signal", () => {
  test('aborted during the call throws its reason', async () => {
    const controller = new AbortController();
    const reason = new Error('the teacher left');
    const { adapt } = setUp([
      () => {
        controller.abort(reason);
        return hangs();
      },
    ]);
    await expect(adapt({ signal: controller.signal })).rejects.toBe(reason);
  });

  test('aborted during the moderation throws its reason', async () => {
    const controller = new AbortController();
    const reason = new Error('the teacher left');
    const { adapt } = setUp([good], {
      check: () => {
        controller.abort(reason);
        return hangs();
      },
    });
    await expect(adapt({ signal: controller.signal })).rejects.toBe(reason);
  });

  test('aborted before throws its reason with no call', async () => {
    const reason = new Error('the teacher left');
    const { adapt, calls } = setUp([good]);
    await expect(adapt({ signal: AbortSignal.abort(reason) })).rejects.toBe(reason);
    expect(calls).toHaveLength(0);
  });
});

describe('a request of the teacher', () => {
  const ask = { request: REQUEST, fresh: false };
  /** `good`, with a change to the text of one section */
  const changed =
    (id: string, change: (text: string) => string) =>
    async (call: Call): Promise<Reply> => {
      const { text = '' } = await good(call);
      const { sections } = JSON.parse(text) as { sections: { id: string; text: string }[] };
      return complete(
        JSON.stringify({
          sections: sections.map((each) => (each.id === id ? { ...each, text: change(each.text) } : each)),
        }),
      );
    };

  test('is moderated first, and then sent to the model with the ages of the lesson', async () => {
    const { adapt, calls, moderated } = setUp([
      (call) => {
        expect(moderated).toHaveBeenCalledTimes(1);
        return good(call);
      },
    ]);
    expect(await adapt(ask)).toMatchObject({ source: 'adapted', promptVersion: 3 });
    expect(moderated.mock.calls[0]?.slice(0, 2)).toEqual([[{ path: 'request', text: REQUEST }], 'he']);
    expect(calls).toHaveLength(1);
    expect(JSON.parse(calls[0]?.messages[1]?.content ?? '')).toMatchObject({
      teacherRequest: REQUEST,
      ageGroup: '13-15',
    });
  });

  test('that the moderator flags is refused, with no call, and is not in the error or the log', async () => {
    const { adapt, calls, info } = setUp([good], { check: () => Promise.resolve(['request']) });
    const error: unknown = await adapt(ask).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(LessonRequestRejectedError);
    expect((error as Error).message + String((error as Error).stack)).not.toContain(REQUEST);
    expect(calls).toHaveLength(0);
    expect(info.mock.calls).toMatchObject([
      [{ outcome: 'request_rejected', attempts: 0 }, 'lesson adaptation'],
    ]);
    expect(JSON.stringify(info.mock.calls)).not.toContain(REQUEST);
  });

  test('that the moderator cannot check gives the base text, with no call', async () => {
    const { adapt, calls, info } = setUp([good], { check: () => Promise.reject(new Error('down')) });
    expect(await adapt(ask)).toEqual(base);
    expect(calls).toHaveLength(0);
    expect(info.mock.calls[0]?.[0]).toMatchObject({ outcome: 'moderation_unavailable', attempts: 0 });
  });

  test('is not in the log, also when an answer has problems', async () => {
    const { adapt, info } = setUp([bad, good]);
    expect(await adapt(ask)).toMatchObject({ source: 'adapted' });
    expect(info).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(info.mock.calls)).not.toMatch(/\p{Script=Hebrew}/u);
  });

  test('allows a longer text, which is too long with no request', async () => {
    const longer = changed('opening-1', (text) => text + ' מילה'.repeat(Math.floor((text.length * 0.7) / 5)));
    expect(await setUp([longer]).adapt(ask)).toMatchObject({ source: 'adapted' });
    expect(await setUp([longer]).adapt()).toEqual(base);
  });

  test('does not allow a flipped answer', async () => {
    const flipped = changed('practice-stage-2', (text) => text.replace('תשובה: סימן אזהרה.', 'תשובה: רגיל.'));
    const { adapt, calls, info } = setUp([flipped]);
    expect(await adapt(ask)).toEqual(base);
    expect(calls).toHaveLength(2);
    expect(info.mock.calls[0]?.[0]).toMatchObject({
      problems: ['practice-stage-2:answers', 'practice-stage-2:answers'],
    });
  });

  test.each([3, 4] as const)('leaves the fixed text of stage %i as it was written', async (focusStage) => {
    const { adapt } = setUp([good]);
    const { sections, source } = await adapt({ ...ask, focusStage });
    expect(source).toBe('adapted');
    const practice = sections.find(({ type }) => type === 'practice');
    const original = strangerLesson().sections.find(({ stage }) => stage === focusStage);
    expect(practice?.text).toBe((original?.text ?? '') + MARK);
    expect(practice?.fixedText).toBe(original?.fixedText);
    expect(practice?.fixedText).toMatch(/\p{Script=Hebrew}/u);
  });
});

test('the log has one line, with numbers and codes and no text', async () => {
  const { adapt, info } = setUp([bad, good]);
  await adapt();
  expect(info.mock.calls).toEqual([
    [
      {
        model: 'test-model',
        outcome: 'ok',
        attempts: 2,
        ms: expect.any(Number) as unknown,
        inputTokens: 200,
        outputTokens: 100,
        problems: selected()
          .filter(({ locked }) => !locked)
          .map(({ id }) => `${id}:missing`),
      },
      'lesson adaptation',
    ],
  ]);
  expect(JSON.stringify(info.mock.calls)).not.toMatch(/\p{Script=Hebrew}/u);
});

test('the log has the code of every failed check in every attempt, and no text of the lesson or the model', async () => {
  const first = async (call: Call): Promise<Reply> => {
    const { text = '' } = await good(call);
    const { sections } = JSON.parse(text) as { sections: { id: string; text: string }[] };
    return complete(
      JSON.stringify({
        sections: [
          ...sections.map((section) =>
            section.id === 'opening-1' ? { ...section, text: `${section.text} secret.com` } : section,
          ),
          { id: 'model words', text: 'more model words' },
        ],
      }),
    );
  };
  const { adapt, info } = setUp([first, complete('sorry, model words')]);
  expect(await adapt()).toEqual(base);
  expect(info.mock.calls[0]?.[0]).toMatchObject({
    outcome: 'problems',
    attempts: 2,
    problems: ['answer:unknown', 'opening-1:link', 'answer:shape'],
  });
  expect(JSON.stringify(info.mock.calls)).not.toMatch(/\p{Script=Hebrew}|model words|secret/u);
});

test('a model without a moderator is refused at construction', () => {
  const transport: ModelTransport = () => Promise.resolve(bad);
  expect(() => new LessonAdapter({ ai: { transport, model: 'test-model' } })).toThrow(/requires a moderator/);
});
