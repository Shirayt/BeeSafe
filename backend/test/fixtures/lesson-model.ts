// A scripted model for the class lessons: no network, and a record of every call
import type { ModelTransport } from '../../src/generation/model-provider.ts';

export type ModelCall = Parameters<ModelTransport>[0];
type Reply = Awaited<ReturnType<ModelTransport>>;
export type ModelStep = (call: ModelCall) => Promise<Reply>;

export const MODEL = 'test-model';
/** What `rewrites` adds to each text */
export const MARK = ' קל';

/** A valid answer: every section, with a word added at its end */
export const rewrites: ModelStep = (call) => {
  const { sections } = JSON.parse(call.messages[1]?.content ?? '') as {
    sections: { id: string; text: string }[];
  };
  return Promise.resolve({
    finish: 'complete',
    text: JSON.stringify({ sections: sections.map(({ id, text }) => ({ id, text: text + MARK })) }),
    usage: { inputTokens: 100, outputTokens: 50 },
  });
};
export const fails: ModelStep = () => Promise.reject(new Error('The vendor is down'));
/** Never answers, whatever its signal says */
export const hangs: ModelStep = () => new Promise(() => undefined);

type Check = NonNullable<ModelTransport['moderator']>['check'];

export function lessonModel(first: ModelStep = rewrites) {
  const calls: ModelCall[] = [];
  let step = first;
  const send = (call: ModelCall): Promise<Reply> => {
    calls.push({ ...call, messages: structuredClone(call.messages) });
    return step(call);
  };
  let check: Check = () => Promise.resolve([]);
  const transport: ModelTransport = Object.assign(send, {
    moderator: { check: (...args: Parameters<Check>) => check(...args) },
  });
  return {
    ai: { transport, model: MODEL },
    calls,
    /** How the model answers from now on */
    answer: (next: ModelStep) => {
      step = next;
    },
    /** What the moderator says from now on. It flags nothing until then */
    moderate: (next: Check) => {
      check = next;
    },
  };
}
