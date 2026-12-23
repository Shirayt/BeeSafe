/**
 * A base lesson for one duration, game and age group, with its unlocked sections rewritten by the model for that age.
 * Whatever goes wrong with the model, the answer is the whole base text: never an error, and never a mix of the two.
 *
 * Privacy: the model gets lesson texts and an age group (adaptation-prompt.ts). The log has numbers and codes, never a text.
 */
import type { LessonAgeGroup, LessonDuration, LessonSection, StageNumber } from '@beesafe/shared';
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
  ageGroup: LessonAgeGroup;
  focusStage: StageNumber | null;
  /** Ask the model again, also for the ages the lesson was written for, and leave the cache as it is */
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

type Outcome =
  | 'ok'
  | 'problems'
  | 'flagged'
  | 'truncated'
  | 'refused'
  | 'timeout'
  | 'provider'
  | 'moderation_unavailable'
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
  /* The oldest first, as a Map keeps them */
  readonly #cache = new Map<string, LessonSection[]>();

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

  async adapt(request: AdaptLessonRequest): Promise<AdaptedLesson> {
    const { lesson, duration, ageGroup, focusStage, fresh, signal } = request;
    signal?.throwIfAborted();
    const selected = selectLessonSections(lesson, { duration, focusStage });
    const ai = this.#ai;
    if (!ai || (ageGroup === lesson.writtenFor && !fresh)) return baseText(selected);

    const key = JSON.stringify([
      lesson.id,
      lesson.version,
      lesson.lang,
      duration,
      ageGroup,
      stageOf(lesson, selected),
      ai.model,
      LESSON_PROMPT_VERSION,
    ]);
    const cached = fresh ? undefined : this.#cache.get(key);
    const texts = cached ? undefined : await this.#ask(ai, request, selected);
    if (!cached && !texts) return baseText(selected);
    const sections =
      cached ??
      selected.map((section) =>
        section.locked ? section : { ...section, text: texts?.get(section.id) ?? section.text },
      );
    if (!cached && !fresh) this.#keep(key, sections);
    return {
      sections: structuredClone(sections),
      source: 'adapted',
      model: ai.model,
      promptVersion: LESSON_PROMPT_VERSION,
    };
  }

  #keep(key: string, sections: LessonSection[]): void {
    this.#cache.delete(key);
    this.#cache.set(key, sections);
    for (const oldest of this.#cache.keys()) {
      if (this.#cache.size <= this.#limits.cacheEntries) break;
      this.#cache.delete(oldest);
    }
  }

  /** The new texts by section ID, or `undefined` when the model gave none that may be used. One log line either way */
  async #ask(
    ai: { transport: ModelTransport; model: string; moderator: Moderator },
    { lesson, unit, ageGroup, signal }: AdaptLessonRequest,
    selected: readonly LessonSection[],
  ): Promise<ReadonlyMap<string, string> | undefined> {
    const started = this.#now();
    const { lang, writtenFor } = lesson;
    const run: Run = {
      ...ai,
      lang,
      unlocked: selected.filter(({ locked }) => !locked),
      deadline: started + this.#limits.totalTimeoutMs,
      usage: { inputTokens: 0, outputTokens: 0 },
      problems: [],
      signal,
    };
    const messages: Messages = buildAdaptationMessages({
      lang,
      ageGroup,
      writtenFor,
      unit,
      sections: selected,
    });
    let attempts = 0;
    /* What the log says when the caller's signal ends the work */
    let outcome: Outcome = 'aborted';
    try {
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
        const { answer, request } = attempt.retry;
        if (answer) messages.push({ role: 'assistant', content: answer });
        messages.push({ role: 'user', content: request });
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
    const { model, transport, moderator, lang, unlocked, deadline, usage, signal } = run;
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

    const checked = checkAdaptation(unlocked, jsonObjectIn(text ?? ''), lang, this.#limits);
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
    const moderated = await within(
      (stop) =>
        moderator.check(
          [...texts].map(([path, newText]) => ({ path, text: newText })),
          lang,
          stop,
        ),
      deadline - this.#now(),
      signal,
    );
    /* A moderator that cannot answer is not a yes */
    if (!moderated.ok) return { outcome: 'moderation_unavailable' };
    if (moderated.value.length > 0) return { outcome: 'flagged', retry: { answer: text, request: SOFTEN } };
    return { outcome: 'ok', texts };
  }
}

const baseText = (sections: LessonSection[]): AdaptedLesson => ({
  sections,
  source: 'base',
  model: null,
  promptVersion: null,
});

/** The stage whose practice was selected, so no focus stage and the default one share a cache entry */
function stageOf(lesson: BaseLesson, selected: readonly LessonSection[]): StageNumber | null {
  const ids = new Set(selected.map(({ id }) => id));
  return lesson.sections.find(({ id, stage }) => stage !== null && ids.has(id))?.stage ?? null;
}
