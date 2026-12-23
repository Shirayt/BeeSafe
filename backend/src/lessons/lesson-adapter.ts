/**
 * A base lesson for one duration and game, with its unlocked sections rewritten by the model as the teacher asked.
 * Whatever goes wrong with the model, the answer is the whole base text: never an error, and never a mix of the two. The one
 * error is LessonRequestRejectedError, for a request the moderator flags.
 *
 * Privacy: the model gets lesson texts, their ages and the teacher's request (adaptation-prompt.ts). The log and the errors
 * have numbers and codes, never a text.
 */
import type { LessonDuration, LessonSection, StageNumber } from '@beesafe/shared';
import type { ModelTransport } from '../generation/model-provider.ts';
import type { Moderator } from '../generation/policy.ts';
import type { Logger } from '../logger.ts';
import { jsonObjectIn } from '../services/unit-generation.service.ts';
import { checkAdaptation, type AdaptationProblem } from './adaptation-check.ts';
import { ADAPTATION_LIMITS, LESSON_PROMPT_VERSION, type AdaptationLimits } from './adaptation-config.ts';
import { buildAdaptationMessages } from './adaptation-prompt.ts';
import type { BaseLesson, LessonLang } from './base-lesson.ts';
import { selectLessonSections } from './select-sections.ts';

export interface LessonAdapterOptions {
  /** `null` when no model is set: every lesson is then the base text */
  ai: { transport: ModelTransport; model: string } | null;
  logger?: Pick<Logger, 'info'>;
  /** The time in milliseconds */
  now?: () => number;
  /** In place of the ones in adaptation-config.ts */
  limits?: Partial<AdaptationLimits>;
}

export interface AdaptLessonRequest {
  lesson: BaseLesson;
  unit: { title: string; summary: string };
  duration: LessonDuration;
  focusStage: StageNumber | null;
  /** What the teacher asked for, in her own words. `null`: nothing, so the answer is the base text unless `fresh` */
  request: string | null;
  /** Ask the model for a new wording also with no request */
  fresh: boolean;
  signal?: AbortSignal | undefined;
}

export interface AdaptedLesson {
  sections: LessonSection[];
  source: 'base' | 'adapted';
  /** What wrote the text, and from which prompt. `null` for the base text */
  model: string | null;
  promptVersion: number | null;
}

/** The moderator flagged the teacher's request, so the model was not asked. The request itself is not in the error */
export class LessonRequestRejectedError extends Error {
  override name = 'LessonRequestRejectedError';

  constructor() {
    super("The moderator flagged the teacher's request");
  }
}

type Outcome =
  | 'ok'
  | 'problems'
  | 'flagged'
  | 'truncated'
  | 'refused'
  | 'timeout'
  | 'provider'
  | 'moderation_unavailable'
  | 'request_rejected'
  | 'aborted';

type Attempt =
  | { outcome: 'ok'; texts: ReadonlyMap<string, string> }
  | { outcome: Exclude<Outcome, 'ok'>; retry?: { answer: string | undefined; request: string } };

type Messages = Parameters<ModelTransport>[0]['messages'];
type Usage = NonNullable<Awaited<ReturnType<ModelTransport>>['usage']>;

/** What the attempts of one lesson share */
interface Run {
  model: string;
  transport: ModelTransport;
  moderator: Moderator;
  lang: LessonLang;
  unlocked: LessonSection[];
  hasRequest: boolean;
  deadline: number;
  usage: Usage;
  /** For the log: every failed check of every attempt, as `section:rule` */
  problems: string[];
  signal: AbortSignal | undefined;
}

const correction = (problems: readonly string[]): string =>
  `The answer has these problems. Fix all of them and return the complete JSON only.\n${problems
    .map((problem) => `- ${problem}`)
    .join('\n')}`;

/** A failed check, for the log. The ID of an unknown section is the model's own text, so it is left out */
const codeOf = ({ sectionId, rule }: AdaptationProblem): string =>
  `${sectionId === null || rule === 'unknown' ? 'answer' : sectionId}:${rule}`;

const SOFTEN =
  'A safety check flagged the wording. Soften it: describe harmful behavior in neutral, age-appropriate words, and keep the meaning and every rule. Return the complete JSON only.';

/**
 * What `work` gives within `ms`, raced with the signal, so work that ignores it cannot hold the request. Throws only the
 * reason of the caller's own signal
 */
async function within<T>(
  work: (signal: AbortSignal) => Promise<T>,
  ms: number,
  caller: AbortSignal | undefined,
): Promise<{ ok: true; value: T } | { ok: false; timedOut: boolean }> {
  caller?.throwIfAborted();
  if (ms <= 0) return { ok: false, timedOut: true };
  const timeout = new AbortController();
  const timer = setTimeout(() => {
    timeout.abort(new Error('timeout'));
  }, ms);
  const signal = AbortSignal.any(caller ? [caller, timeout.signal] : [timeout.signal]);
  try {
    /* Listens before the work starts, so an abort in its first step is not missed */
    const stopped = new Promise<never>((_resolve, reject) => {
      signal.addEventListener('abort', () => {
        reject(new Error('stopped'));
      });
    });
    const value = await Promise.race([stopped, Promise.resolve().then(() => work(signal))]);
    caller?.throwIfAborted();
    return { ok: true, value };
  } catch {
    caller?.throwIfAborted();
    return { ok: false, timedOut: timeout.signal.aborted };
  } finally {
    clearTimeout(timer);
  }
}

export class LessonAdapter {
  readonly #ai: { transport: ModelTransport; model: string; moderator: Moderator } | null;
  readonly #logger: LessonAdapterOptions['logger'];
  readonly #now: () => number;
  readonly #limits: AdaptationLimits;

  constructor({ ai, logger, now = Date.now, limits }: LessonAdapterOptions) {
    if (ai) {
      const { moderator } = ai.transport;
      if (!moderator) throw new Error('Lesson adaptation requires a moderator');
      this.#ai = { ...ai, moderator };
    } else this.#ai = null;
    this.#logger = logger;
    this.#now = now;
    this.#limits = { ...ADAPTATION_LIMITS, ...limits };
  }

  async adapt(options: AdaptLessonRequest): Promise<AdaptedLesson> {
    const { lesson, duration, focusStage, request, fresh, signal } = options;
    signal?.throwIfAborted();
    const selected = selectLessonSections(lesson, { duration, focusStage });
    const ai = this.#ai;
    if (!ai || (request === null && !fresh)) return baseText(selected);
    const texts = await this.#ask(ai, options, selected);
    if (!texts) return baseText(selected);
    return {
      sections: selected.map((section) =>
        section.locked ? section : { ...section, text: texts.get(section.id) ?? section.text },
      ),
      source: 'adapted',
      model: ai.model,
      promptVersion: LESSON_PROMPT_VERSION,
    };
  }

  /** The new texts by section ID, or `undefined` when the model gave none that may be used. One log line either way */
  async #ask(
    ai: { transport: ModelTransport; model: string; moderator: Moderator },
    { lesson, unit, request, signal }: AdaptLessonRequest,
    selected: readonly LessonSection[],
  ): Promise<ReadonlyMap<string, string> | undefined> {
    const started = this.#now();
    const { lang } = lesson;
    const run: Run = {
      ...ai,
      lang,
      unlocked: selected.filter(({ locked }) => !locked),
      hasRequest: request !== null,
      deadline: started + this.#limits.totalTimeoutMs,
      usage: { inputTokens: 0, outputTokens: 0 },
      problems: [],
      signal,
    };
    const messages: Messages = buildAdaptationMessages({
      lang,
      ageGroup: lesson.writtenFor,
      request,
      unit,
      sections: selected,
    });
    let attempts = 0;
    /* What the log says when the caller's signal ends the work */
    let outcome: Outcome = 'aborted';
    try {
      if (request !== null) {
        const flagged = await this.#moderate(run, [{ path: 'request', text: request }]);
        if (flagged === null) {
          outcome = 'moderation_unavailable';
          return undefined;
        }
        if (flagged) {
          outcome = 'request_rejected';
          throw new LessonRequestRejectedError();
        }
      }
      for (;;) {
        attempts += 1;
        const attempt = await this.#attempt(run, messages);
        if (attempt.outcome === 'ok') {
          outcome = 'ok';
          return attempt.texts;
        }
        if (!attempt.retry || attempts >= this.#limits.maxAttempts) {
          outcome = attempt.outcome;
          return undefined;
        }
        const { answer, request: correctionRequest } = attempt.retry;
        if (answer) messages.push({ role: 'assistant', content: answer });
        messages.push({ role: 'user', content: correctionRequest });
      }
    } finally {
      this.#logger?.info(
        {
          model: ai.model,
          outcome,
          attempts,
          ms: this.#now() - started,
          ...run.usage,
          problems: run.problems,
        },
        'lesson adaptation',
      );
    }
  }

  /** One round trip: the new texts, checked and moderated, or why they cannot be used and what to ask next, if anything */
  async #attempt(run: Run, messages: Messages): Promise<Attempt> {
    const { model, transport, lang, unlocked, hasRequest, deadline, usage, signal } = run;
    const { attemptTimeoutMs, maxOutputTokens } = this.#limits;
    const answered = await within(
      (stop) => transport({ model, messages: [...messages], format: 'json', signal: stop, maxOutputTokens }),
      Math.min(attemptTimeoutMs, deadline - this.#now()),
      signal,
    );
    if (!answered.ok) return { outcome: answered.timedOut ? 'timeout' : 'provider' };
    const { finish, text, usage: used } = answered.value;
    usage.inputTokens += used?.inputTokens ?? 0;
    usage.outputTokens += used?.outputTokens ?? 0;
    if (finish === 'refused') return { outcome: 'refused' };
    if (finish === 'truncated')
      return {
        outcome: 'truncated',
        retry: { answer: text, request: correction(['the answer was cut off: write shorter texts']) },
      };

    const checked = checkAdaptation(unlocked, jsonObjectIn(text ?? ''), lang, {
      hasRequest,
      ratios: this.#limits,
    });
    if (checked.problems) {
      run.problems.push(...checked.problems.map(codeOf));
      return {
        outcome: 'problems',
        retry: {
          answer: text,
          request: correction(
            checked.problems.map(({ sectionId, rule, message }) =>
              sectionId === null ? `${rule}: ${message}` : `${sectionId}: ${rule}: ${message}`,
            ),
          ),
        },
      };
    }

    const { texts } = checked;
    const flagged = await this.#moderate(
      run,
      [...texts].map(([path, newText]) => ({ path, text: newText })),
    );
    if (flagged === null) return { outcome: 'moderation_unavailable' };
    if (flagged) return { outcome: 'flagged', retry: { answer: text, request: SOFTEN } };
    return { outcome: 'ok', texts };
  }

  /** Whether the moderator flags one of the texts. `null` when it cannot answer, which is not a yes */
  async #moderate(
    { moderator, lang, deadline, signal }: Run,
    texts: { path: string; text: string }[],
  ): Promise<boolean | null> {
    const moderated = await within(
      (stop) => moderator.check(texts, lang, stop),
      deadline - this.#now(),
      signal,
    );
    return moderated.ok ? moderated.value.length > 0 : null;
  }
}

const baseText = (sections: LessonSection[]): AdaptedLesson => ({
  sections,
  source: 'base',
  model: null,
  promptVersion: null,
});
