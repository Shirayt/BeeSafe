/**
 * Writes a draft of a version 5 unit for a teacher to review (step 10a). The service owns the loop and the checks and knows
 * nothing about any model: a provider answers with text, and the text is data. A draft is returned only if `parseDraftV5`
 * accepts it (the same validator the server uses for every unit) and the server's own rules hold (policy.ts). If not, the
 * problems go back to the provider, up to `maxAttempts` times in all, and then the call fails: an invalid draft is never
 * returned, and nothing is ever saved here.
 *
 * Privacy: what goes to the provider is the request (a topic, an age group, a language, the teacher's wishes) and the format.
 * No player, class or student record is read here. Nothing the teacher or the provider wrote is logged: the log has the
 * provider's name, the number of attempts, the outcome and the time.
 */
import {
  adviceV5,
  parseDraftV5,
  type GenerateUnitRequest,
  type GenerateUnitResponse,
  type GenerationFailureDetails,
  type GenerationPolicyProblem,
  type GenerationUsage,
  type ProblemV5,
  type UnitV5,
} from '@beesafe/shared';
import { AppError } from '../errors/app-error.ts';
import { ModelProvider } from '../generation/model-provider.ts';
import { GenerationLimits } from '../generation/limits.ts';
import { policyProblems, textsOf, type Moderator } from '../generation/policy.ts';
import { correctionMessage, requestMessage, systemPrompt } from '../generation/prompt.ts';
import {
  ProviderRejected,
  ProviderTruncated,
  type GenerationCallOptions,
  type GenerationProvider,
  type ProviderMessage,
} from '../generation/provider.ts';
import type { Logger } from '../logger.ts';

export interface UnitGenerationOptions {
  provider: GenerationProvider;
  limits?: GenerationLimits;
  /** How many times the provider may be asked for one request, the first answer included */
  maxAttempts?: number;
  /** How long one answer may take, in milliseconds */
  timeoutMs?: number;
  /** How long the whole request may take, all attempts together: the teacher never waits longer than this */
  deadlineMs?: number;
  /** The most one attempt's answer may have, in tokens (the provider's own limit) */
  maxOutputTokens?: number;
  /** The most all the attempts of one request may use, input and output. An attempt that could pass it is not made */
  maxTotalTokens?: number;
  /** A second opinion on the draft, on top of the rules (policy.ts). None by default */
  moderator?: Moderator;
  logger?: Pick<Logger, 'info' | 'warn'>;
  /** For the elapsed time in the log */
  clock?: () => number;
}

export const DEFAULT_MAX_ATTEMPTS = 3;
/* A whole unit is thousands of tokens of JSON: a real model needs well over a minute for one. Measured with gpt-6.1-terra
   on 2026-12-21, two attempts of 45 s each both ran out before any answer */
export const DEFAULT_TIMEOUT_MS = 150_000;
export const DEFAULT_DEADLINE_MS = 240_000;
export const DEFAULT_MAX_OUTPUT_TOKENS = 16_000;
export const DEFAULT_MAX_TOTAL_TOKENS = 60_000;
/** Hebrew and Arabic cost about one token for every two characters: an estimate when the provider does not report */
export const CHARS_PER_TOKEN = 2;
/** Less time than this is left: another attempt could not finish */
const MIN_ATTEMPT_MS = 1000;
/** An answer longer than a unit may be is not read */
const MAX_ANSWER_CHARS = 600_000;

type Failure =
  | { reason: 'malformed' }
  | { reason: 'truncated' }
  | { reason: 'moderation_unavailable'; timedOut: boolean }
  | { reason: 'invalid'; problems: ProblemV5[] }
  | { reason: 'policy'; policy: GenerationPolicyProblem[] }
  | { reason: 'provider'; timedOut: boolean };

const tokensOf = (chars: number): number => Math.ceil(chars / CHARS_PER_TOKEN);

/** The JSON object in an answer: a bare object, or one inside a code fence or after a line of talk */
export function jsonObjectIn(answer: string): unknown {
  if (answer.length > MAX_ANSWER_CHARS) return undefined;
  const text = answer
    .trim()
    .replace(/^```[a-z]*\s*/i, '')
    .replace(/\s*```$/, '');
  const from = text.indexOf('{');
  const to = text.lastIndexOf('}');
  if (from < 0 || to <= from) return undefined;
  try {
    const value: unknown = JSON.parse(text.slice(from, to + 1));
    return value !== null && typeof value === 'object' && !Array.isArray(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

export class UnitGenerationService {
  readonly #provider: GenerationProvider;
  readonly #limits: GenerationLimits;
  readonly #maxAttempts: number;
  readonly #timeoutMs: number;
  readonly #deadlineMs: number;
  readonly #maxOutputTokens: number;
  readonly #maxTotalTokens: number;
  readonly #moderator: Moderator | undefined;
  readonly #logger: UnitGenerationOptions['logger'];
  readonly #clock: () => number;

  constructor(options: UnitGenerationOptions) {
    if (options.provider instanceof ModelProvider && !options.moderator)
      throw new Error('Model generation requires a moderator');
    this.#provider = options.provider;
    this.#limits = options.limits ?? new GenerationLimits();
    this.#maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
    this.#timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.#deadlineMs = options.deadlineMs ?? DEFAULT_DEADLINE_MS;
    this.#maxOutputTokens = options.maxOutputTokens ?? DEFAULT_MAX_OUTPUT_TOKENS;
    this.#maxTotalTokens = options.maxTotalTokens ?? DEFAULT_MAX_TOTAL_TOKENS;
    this.#moderator = options.moderator;
    this.#logger = options.logger;
    this.#clock = options.clock ?? Date.now;
  }

  /**
   * One draft for `teacherId`, or an AppError: 429 (limits), 504 `generation_timeout` (every attempt too slow, or the deadline
   * of the whole request), 502 `generation_failed` (no valid draft, or the next attempt would pass the token budget)
   */
  async generate(teacherId: string, request: GenerateUnitRequest): Promise<GenerateUnitResponse> {
    const release = this.#limits.acquire(teacherId);
    const started = this.#clock();
    const deadline = started + this.#deadlineMs;
    const usage: GenerationUsage = { inputTokens: 0, outputTokens: 0, estimated: false };
    let attempts = 0;
    let truncatedAttempts = 0;
    /* Each attempt that failed and why, for the log (a request may stop after it, so these are not all retries): reasons and codes, never the text */
    const failedAttempts: string[] = [];
    const stats = () => ({ attempts, usage, ...(truncatedAttempts > 0 && { truncatedAttempts }) });
    try {
      const system = systemPrompt(request.lang);
      const messages: ProviderMessage[] = [requestMessage(request)];
      let last: Failure = { reason: 'provider', timedOut: false };
      let onlyTimeouts = true;
      let stopped: 'budget' | 'deadline' | undefined;
      for (let attempt = 1; attempt <= this.#maxAttempts; attempt += 1) {
        const remaining = deadline - this.#clock();
        if (remaining < MIN_ATTEMPT_MS && attempt > 1) {
          stopped = 'deadline';
          break;
        }
        /* The worst this attempt can add: all it sends, and the longest answer allowed */
        const sent = tokensOf(system.length + messages.reduce((sum, { text }) => sum + text.length, 0));
        if (
          attempt > 1 &&
          usage.inputTokens + usage.outputTokens + sent + this.#maxOutputTokens > this.#maxTotalTokens
        ) {
          stopped = 'budget';
          break;
        }
        attempts = attempt;
        const answer = await this.#ask(
          { system, messages, attempt, request },
          Math.min(this.#timeoutMs, Math.max(remaining, MIN_ATTEMPT_MS)),
          usage,
          sent,
          deadline,
        );
        if (answer.failure === undefined) {
          this.#log('ok', attempt, started, usage, failedAttempts);
          return {
            draft: answer.unit,
            advice: adviceV5(answer.unit),
            ...stats(),
            provider: this.#provider.name,
          };
        }
        last = answer.failure;
        failedAttempts.push(failureSummary(last));
        onlyTimeouts &&= last.reason === 'provider' && last.timedOut;
        /* The same request again would be just as slow, and the call that ran out may be charged anyway */
        if (last.reason === 'provider' && last.timedOut) break;
        if (last.reason === 'truncated') truncatedAttempts += 1;
        if (last.reason === 'moderation_unavailable') {
          if (last.timedOut) stopped = 'deadline';
          break;
        }
        /* The model is shown its own answer and what was wrong with it, and nothing else of ours */
        if (answer.text !== undefined)
          messages.push(
            { role: 'assistant', text: answer.text },
            correctionMessage(
              last.reason === 'invalid' ? last.problems : [],
              last.reason === 'policy' ? last.policy : [],
              last.reason === 'malformed',
            ),
          );
      }
      const outcome = stopped ?? (onlyTimeouts ? 'timeout' : last.reason);
      this.#log(outcome, attempts, started, usage, failedAttempts);
      if (stopped === 'deadline' || (stopped === undefined && onlyTimeouts))
        throw new AppError(504, 'generation_timeout', 'The draft took too long to write', {
          details: { ...stats(), reason: stopped ?? 'timeout' },
        });
      throw new AppError(502, 'generation_failed', 'No valid draft could be written', {
        details: {
          ...stats(),
          reason: stopped ?? last.reason,
          problems: last.reason === 'invalid' ? last.problems : [],
          policy: last.reason === 'policy' ? last.policy : [],
        } satisfies GenerationFailureDetails,
      });
    } catch (error) {
      if (!(error instanceof ProviderRejected)) throw error;
      this.#log('provider', attempts, started, usage, failedAttempts, error.status);
      throw new AppError(502, 'generation_failed', 'The generation provider rejected the request', {
        details: {
          ...stats(),
          reason: 'provider',
          providerStatus: error.status,
          problems: [],
          policy: [],
        } satisfies GenerationFailureDetails,
      });
    } finally {
      release();
    }
  }

  /** One round trip: the provider's answer, parsed and checked, or why it cannot be used. Adds what it used to `usage` */
  async #ask(
    input: { system: string; messages: ProviderMessage[]; attempt: number; request: GenerateUnitRequest },
    timeoutMs: number,
    usage: GenerationUsage,
    estimatedInput: number,
    deadline: number,
  ): Promise<{ unit: UnitV5; failure?: undefined } | { failure: Failure; text?: string }> {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort(new Error('timeout'));
    }, timeoutMs);
    let reported: { inputTokens: number; outputTokens: number } | undefined;
    const options: GenerationCallOptions = {
      signal: controller.signal,
      maxOutputTokens: this.#maxOutputTokens,
      onUsage: (used) => {
        reported = used;
      },
    };
    let text: string;
    try {
      /* Raced with the signal, so a provider that ignores it cannot hold the request past the time */
      text = await Promise.race([
        this.#provider.complete({ ...input, messages: [...input.messages] }, options),
        new Promise<never>((_resolve, reject) => {
          controller.signal.addEventListener('abort', () => {
            reject(new Error('timeout'));
          });
        }),
      ]);
    } catch (error) {
      /* A call that did not finish is charged as what was sent: the answer, if any, was never seen */
      usage.inputTokens += reported?.inputTokens ?? estimatedInput;
      usage.outputTokens += reported?.outputTokens ?? 0;
      usage.estimated ||= reported === undefined;
      if (error instanceof ProviderRejected) throw error;
      if (error instanceof ProviderTruncated) return { failure: { reason: 'truncated' } };
      return { failure: { reason: 'provider', timedOut: controller.signal.aborted } };
    } finally {
      clearTimeout(timer);
    }
    usage.inputTokens += reported?.inputTokens ?? estimatedInput;
    usage.outputTokens += reported?.outputTokens ?? tokensOf(text.length);
    usage.estimated ||= reported === undefined;
    const value = jsonObjectIn(text);
    if (value === undefined) return { failure: { reason: 'malformed' }, text: text.slice(0, 2000) };
    const parsed = parseDraftV5(value);
    if (!parsed.ok) return { failure: { reason: 'invalid', problems: parsed.problems }, text };
    const policy = policyProblems(parsed.unit, input.request.lang);
    /* Only a draft the rules accept is moderated: a refused one is refused anyway, and a moderator may cost a call */
    if (this.#moderator && !policy.length) {
      const refused = await this.#moderate(this.#moderator, parsed.unit, input.request.lang, deadline);
      /* A moderator that cannot answer in time is not a yes: the draft is not returned */
      if (refused === undefined)
        return { failure: { reason: 'moderation_unavailable', timedOut: this.#clock() >= deadline } };
      for (const path of refused) policy.push({ path, code: 'flagged' });
    }
    if (policy.length) return { failure: { reason: 'policy', policy }, text };
    return { unit: parsed.unit };
  }

  /**
   * The moderator's answer within what is left of the request's deadline, or `undefined` when it fails or runs out of
   * time. Raced with the signal, so a moderator that ignores it cannot hold the request, or the teacher's place, past it
   */
  async #moderate(
    moderator: Moderator,
    unit: UnitV5,
    lang: GenerateUnitRequest['lang'],
    deadline: number,
  ): Promise<string[] | undefined> {
    const left = deadline - this.#clock();
    if (left <= 0) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort(new Error('timeout'));
    }, left);
    try {
      return await Promise.race([
        moderator.check(textsOf(unit), lang, controller.signal),
        new Promise<never>((_resolve, reject) => {
          controller.signal.addEventListener('abort', () => {
            reject(new Error('timeout'));
          });
        }),
      ]);
    } catch (error) {
      if (error instanceof ProviderRejected) throw error;
      return undefined;
    } finally {
      clearTimeout(timer);
    }
  }

  #log(
    outcome: string,
    attempts: number,
    started: number,
    usage: GenerationUsage,
    failedAttempts: readonly string[],
    providerStatus?: number,
  ): void {
    this.#logger?.info(
      {
        provider: this.#provider.name,
        outcome,
        ...(providerStatus !== undefined && { providerStatus }),
        attempts,
        ...(failedAttempts.length > 0 && { failedAttempts }),
        ms: this.#clock() - started,
        inputTokens: usage.inputTokens,
        outputTokens: usage.outputTokens,
        estimated: usage.estimated,
      },
      'unit generation',
    );
  }
}

/** The most places one failed attempt names in the log */
const LOGGED_PATHS = 3;

/**
 * One failed attempt as "reason", "reason:code,code" or "reason:code,code@path,path" (each code once, the first few
 * places): what the log may say. A path is a place in the unit's structure ("s1.items.3.followers"), never its text
 */
function failureSummary(failure: {
  reason: string;
  problems?: readonly { code: string; path: string }[];
  policy?: readonly { code: string; path: string }[];
}): string {
  const all = [...(failure.problems ?? []), ...(failure.policy ?? [])];
  const codes = [...new Set(all.map(({ code }) => code))];
  const paths = [...new Set(all.map(({ path }) => path || '(unit)'))].slice(0, LOGGED_PATHS);
  if (!codes.length) return failure.reason;
  return `${failure.reason}:${codes.join(',')}${paths.length ? `@${paths.join(',')}` : ''}`;
}
