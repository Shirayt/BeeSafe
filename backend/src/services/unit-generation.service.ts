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
  type ProblemV5,
  type UnitV5,
} from '@beesafe/shared';
import { AppError } from '../errors/app-error.ts';
import { GenerationLimits } from '../generation/limits.ts';
import { policyProblems } from '../generation/policy.ts';
import { correctionMessage, requestMessage, systemPrompt } from '../generation/prompt.ts';
import type { GenerationProvider, ProviderMessage } from '../generation/provider.ts';
import type { Logger } from '../logger.ts';

export interface UnitGenerationOptions {
  provider: GenerationProvider;
  limits?: GenerationLimits;
  /** How many times the provider may be asked for one request, the first answer included */
  maxAttempts?: number;
  /** How long one answer may take, in milliseconds */
  timeoutMs?: number;
  /** A finished unit of the app in `lang`, shown to the model as a cut-down shape of the format. Optional */
  reference?: (lang: GenerateUnitRequest['lang']) => UnitV5 | undefined;
  logger?: Pick<Logger, 'info' | 'warn'>;
  /** For the elapsed time in the log */
  clock?: () => number;
}

export const DEFAULT_MAX_ATTEMPTS = 3;
export const DEFAULT_TIMEOUT_MS = 60_000;
/** An answer longer than a unit may be is not read */
const MAX_ANSWER_CHARS = 600_000;

type Failure =
  | { reason: 'malformed' }
  | { reason: 'invalid'; problems: ProblemV5[] }
  | { reason: 'policy'; policy: GenerationPolicyProblem[] }
  | { reason: 'provider'; timedOut: boolean };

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
  readonly #reference: UnitGenerationOptions['reference'];
  readonly #logger: UnitGenerationOptions['logger'];
  readonly #clock: () => number;

  constructor(options: UnitGenerationOptions) {
    this.#provider = options.provider;
    this.#limits = options.limits ?? new GenerationLimits();
    this.#maxAttempts = options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS;
    this.#timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.#reference = options.reference;
    this.#logger = options.logger;
    this.#clock = options.clock ?? Date.now;
  }

  /** One draft for `teacherId`, or an AppError: 429 (limits), 504 `generation_timeout`, 502 `generation_failed` */
  async generate(teacherId: string, request: GenerateUnitRequest): Promise<GenerateUnitResponse> {
    const release = this.#limits.acquire(teacherId);
    const started = this.#clock();
    try {
      const system = systemPrompt(request.lang, this.#reference?.(request.lang));
      const messages: ProviderMessage[] = [requestMessage(request)];
      let last: Failure = { reason: 'provider', timedOut: false };
      let onlyTimeouts = true;
      for (let attempt = 1; attempt <= this.#maxAttempts; attempt += 1) {
        const answer = await this.#ask({ system, messages, attempt, request });
        if (answer.failure === undefined) {
          this.#log('ok', attempt, started);
          return {
            draft: answer.unit,
            advice: adviceV5(answer.unit),
            attempts: attempt,
            provider: this.#provider.name,
          };
        }
        last = answer.failure;
        onlyTimeouts &&= last.reason === 'provider' && last.timedOut;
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
      this.#log(onlyTimeouts ? 'timeout' : last.reason, this.#maxAttempts, started);
      if (onlyTimeouts)
        throw new AppError(504, 'generation_timeout', 'The draft took too long to write', {
          details: { attempts: this.#maxAttempts },
        });
      throw new AppError(502, 'generation_failed', 'No valid draft could be written', {
        details: {
          attempts: this.#maxAttempts,
          reason: last.reason,
          problems: last.reason === 'invalid' ? last.problems : [],
          policy: last.reason === 'policy' ? last.policy : [],
        } satisfies GenerationFailureDetails,
      });
    } finally {
      release();
    }
  }

  /** One round trip: the provider's answer, parsed and checked, or why it cannot be used */
  async #ask(input: {
    system: string;
    messages: ProviderMessage[];
    attempt: number;
    request: GenerateUnitRequest;
  }): Promise<{ unit: UnitV5; failure?: undefined } | { failure: Failure; text?: string }> {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort(new Error('timeout'));
    }, this.#timeoutMs);
    let text: string;
    try {
      /* Raced with the signal, so a provider that ignores it cannot hold the request past the time */
      text = await Promise.race([
        this.#provider.complete({ ...input, messages: [...input.messages] }, { signal: controller.signal }),
        new Promise<never>((_resolve, reject) => {
          controller.signal.addEventListener('abort', () => {
            reject(new Error('timeout'));
          });
        }),
      ]);
    } catch {
      return { failure: { reason: 'provider', timedOut: controller.signal.aborted } };
    } finally {
      clearTimeout(timer);
    }
    const value = jsonObjectIn(text);
    if (value === undefined) return { failure: { reason: 'malformed' }, text: text.slice(0, 2000) };
    const parsed = parseDraftV5(value);
    if (!parsed.ok) return { failure: { reason: 'invalid', problems: parsed.problems }, text };
    const policy = policyProblems(parsed.unit, input.request.lang);
    if (policy.length) return { failure: { reason: 'policy', policy }, text };
    return { unit: parsed.unit };
  }

  #log(outcome: string, attempts: number, started: number): void {
    this.#logger?.info(
      { provider: this.#provider.name, outcome, attempts, ms: this.#clock() - started },
      'unit generation',
    );
  }
}
