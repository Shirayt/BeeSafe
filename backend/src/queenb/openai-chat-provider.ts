/**
 * QueenB's replies from OpenAI (the Responses API, POST /v1/responses), the team's paid provider. It is sent only
 * what the service gives every provider (ChatInput): the system instructions as `instructions`, and the guarded data
 * (renderUserTurn) as the one user input. The service still does everything around it: the safety check before,
 * the limits, the timeout and validateReply after.
 *
 * `store: false` is sent with every call, so OpenAI keeps no response to fetch later, and no conversation state is
 * kept with it either: each call carries what the service sends. The key goes in the Authorization header only, and
 * no error here holds it, a message, a reply or OpenAI's own error text: every error is an OpenAIError with a fixed
 * `code`, which the service may log.
 */
import type { ChatInput, ChatProvider, ChatReply, ChatUsage } from './chat-provider.ts';
import { renderUserTurn } from './safety/instructions.ts';

/**
 * The model by default: OpenAI's small model for focused, high-volume tasks, and its cheapest current one
 * (developers.openai.com/api/docs/pricing, checked on 21/12/2026: $0.10 input, $0.01 cached input, $0.50 output per
 * million tokens). Its Hebrew and Arabic have not been tested yet with QueenB's prompts
 */
export const DEFAULT_OPENAI_MODEL = 'gpt-6-luna';

const ENDPOINT = 'https://api.openai.com/v1/responses';

/** The wait before the one retry after OpenAI's own error: short, within the service's 15 seconds */
export const RETRY_DELAY_MS = 700;

/** How long the provider refuses at once after a 429 for the rate, when OpenAI sends no Retry-After */
export const RATE_LIMIT_COOLDOWN_MS = 20_000;

/** How long it refuses after OpenAI said the account's credit is used up: no call is spent learning that again */
export const QUOTA_COOLDOWN_MS = 10 * 60_000;

/**
 * Why there is no reply, as a fixed code:
 * - `rate_limit`: 429 for too many requests or tokens a minute; `quota`: 429, the account has no credit left
 *   (insufficient_quota); `cooldown`: refused without a call, after either;
 * - `auth`: the key is wrong, revoked or not allowed (401, 403);
 * - `bad_request`: OpenAI refused the request (400, 404 for an unknown model, or a setting the model does not take);
 * - `unavailable`: OpenAI's error (5xx); `http`: any other status; `network`: no answer at all;
 * - `blocked`: the model refused, or OpenAI's filter stopped the reply; `max_tokens`: the reply was cut off;
 * - `failed`: the response says it failed; `invalid_response`: no text, or not the shape the API documents.
 */
export type OpenAIErrorCode =
  | 'rate_limit'
  | 'quota'
  | 'cooldown'
  | 'auth'
  | 'bad_request'
  | 'unavailable'
  | 'http'
  | 'network'
  | 'blocked'
  | 'max_tokens'
  | 'failed'
  | 'invalid_response';

export class OpenAIError extends Error {
  override name = 'OpenAIError';
  readonly code: OpenAIErrorCode;

  constructor(code: OpenAIErrorCode) {
    super(`OpenAI gave no reply: ${code}`);
    this.code = code;
  }
}

/** How much a reasoning model thinks before it replies. `none` by default: QueenB's short hints need none */
export const OPENAI_REASONING_EFFORTS = ['none', 'minimal', 'low', 'medium'] as const;
export type OpenAIReasoningEffort = (typeof OPENAI_REASONING_EFFORTS)[number];

export interface OpenAIOptions {
  apiKey: string;
  /** DEFAULT_OPENAI_MODEL when unset */
  model?: string | undefined;
  /** none when unset. Sent only to a reasoning model (GPT-5 and later, the o series) */
  reasoningEffort?: OpenAIReasoningEffort | undefined;
  /** For tests: the HTTP client, in place of the global fetch */
  fetch?: typeof fetch;
  now?: () => number;
  /** How long to wait before trying again after OpenAI's own error (5xx) */
  retryDelayMs?: number;
}

/* The part of the response this reads; everything is checked, since it comes from outside */
interface OutputContent {
  type?: unknown;
  text?: unknown;
}
interface OutputItem {
  type?: unknown;
  content?: unknown;
}
interface OpenAIResponse {
  status?: unknown;
  incomplete_details?: { reason?: unknown } | null;
  output?: unknown;
  usage?: unknown;
  model?: unknown;
}

/** A plain model name, such as gpt-6-luna or gpt-5.4-mini-2026-03-17 */
const MODEL_NAME = /^[\w.-]{1,80}$/;

/** A model that takes `reasoning`: GPT-5 and later, and the o series. An older one (gpt-4.1-mini) refuses it */
const reasons = (model: string): boolean => /^(?:gpt-(?:[5-9]|\d{2,})|o\d)/.test(model);

/** A fixed code of OpenAI's error body, such as insufficient_quota: a short plain word, never its message */
const FIXED_CODE = /^[a-z_]{1,60}$/;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Waits, unless the signal aborts first: then rejects with its reason */
const waitFor = (ms: number, signal: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(signal.reason as Error);
      },
      { once: true },
    );
  });

/** The fixed fields of OpenAI's error body ({ error: { type, code } }). Its message is never read: it may quote */
async function errorCodes(response: Response): Promise<string[]> {
  let error: unknown;
  try {
    error = ((await response.json()) as { error?: unknown }).error;
  } catch {
    return [];
  }
  if (typeof error !== 'object' || error === null) return [];
  const { type, code } = error as Record<string, unknown>;
  return [type, code].filter((value): value is string => typeof value === 'string' && FIXED_CODE.test(value));
}

/** The seconds of a Retry-After header, when it says a number */
const retryAfterMs = (response: Response): number | undefined => {
  const value = response.headers.get('retry-after');
  return value && /^\d+(?:\.\d+)?$/.test(value) ? Number(value) * 1000 : undefined;
};

const count = (value: unknown): number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0;

const field = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>)[key] : undefined;

export class OpenAIChatProvider implements ChatProvider {
  readonly name = 'openai';
  readonly model: string;
  readonly reasoningEffort: OpenAIReasoningEffort;
  readonly #apiKey: string;
  readonly #fetch: typeof fetch;
  readonly #now: () => number;
  readonly #retryDelayMs: number;
  #refuseUntil = 0;

  constructor({
    apiKey,
    model = DEFAULT_OPENAI_MODEL,
    reasoningEffort = 'none',
    fetch: http = fetch,
    now = Date.now,
    retryDelayMs = RETRY_DELAY_MS,
  }: OpenAIOptions) {
    if (!apiKey) throw new Error('The OpenAI provider needs OPENAI_API_KEY');
    if (!MODEL_NAME.test(model)) throw new Error('OPENAI_MODEL is not a model name');
    this.#apiKey = apiKey;
    this.model = model;
    this.reasoningEffort = reasoningEffort;
    this.#fetch = http;
    this.#now = now;
    this.#retryDelayMs = retryDelayMs;
  }

  async reply(input: ChatInput, signal: AbortSignal): Promise<ChatReply> {
    /* After a 429 OpenAI refuses for a while: no call is spent learning that again */
    if (this.#now() < this.#refuseUntil) throw new OpenAIError('cooldown');
    try {
      return await this.#call(input, signal);
    } catch (error) {
      /* OpenAI's own error (5xx) is tried once more, after a short wait, while the service still waits; nothing
         else is, and a 429 never */
      if (!(error instanceof OpenAIError) || error.code !== 'unavailable' || signal.aborted) throw error;
      await waitFor(this.#retryDelayMs, signal);
      return this.#call(input, signal);
    }
  }

  async #call(input: ChatInput, signal: AbortSignal): Promise<ChatReply> {
    let response: Response;
    try {
      response = await this.#fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${this.#apiKey}` },
        body: JSON.stringify(this.#body(input)),
        signal,
      });
    } catch {
      /* An abort is the service's own timeout: it is passed on, so the service sees why */
      if (signal.aborted) throw signal.reason as Error;
      throw new OpenAIError('network');
    }
    if (!response.ok) throw await this.#httpError(response);
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      if (signal.aborted) throw signal.reason as Error;
      throw new OpenAIError('invalid_response');
    }
    return this.#read(body);
  }

  #body({ system, prompt, maxOutputTokens }: ChatInput) {
    return {
      model: this.model,
      instructions: system,
      input: [{ role: 'user', content: renderUserTurn(prompt) }],
      /* Reasoning tokens count in it too: `none` keeps them at zero */
      max_output_tokens: maxOutputTokens,
      /* OpenAI keeps no response of the chat: the conversations are not stored */
      store: false,
      ...(reasons(this.model) && { reasoning: { effort: this.reasoningEffort } }),
    };
  }

  async #httpError(response: Response): Promise<OpenAIError> {
    /* OpenAI's error body is read for its fixed fields only (type, code), never its message */
    const codes = await errorCodes(response);
    const { status } = response;
    if (status === 429) {
      if (codes.includes('insufficient_quota')) {
        this.#refuseUntil = this.#now() + QUOTA_COOLDOWN_MS;
        return new OpenAIError('quota');
      }
      this.#refuseUntil = this.#now() + Math.min(retryAfterMs(response) ?? RATE_LIMIT_COOLDOWN_MS, DAY_MS);
      return new OpenAIError('rate_limit');
    }
    if (status === 401 || status === 403) return new OpenAIError('auth');
    if (status === 400 || status === 404) return new OpenAIError('bad_request');
    if (status >= 500) return new OpenAIError('unavailable');
    return new OpenAIError('http');
  }

  #read(json: unknown): ChatReply {
    if (typeof json !== 'object' || json === null) throw new OpenAIError('invalid_response');
    const body = json as OpenAIResponse;
    if (body.status === 'incomplete') {
      const reason = field(body.incomplete_details, 'reason');
      throw new OpenAIError(reason === 'max_output_tokens' ? 'max_tokens' : 'blocked');
    }
    if (body.status === 'failed' || body.status === 'cancelled') throw new OpenAIError('failed');
    if (body.status !== 'completed') throw new OpenAIError('invalid_response');
    const items = Array.isArray(body.output) ? (body.output as OutputItem[]) : [];
    /* Only the message is QueenB's words: a reasoning item is the model's thinking */
    const contents = items
      .filter((item) => item.type === 'message' && Array.isArray(item.content))
      .flatMap((item) => item.content as OutputContent[]);
    if (contents.some((content) => content.type === 'refusal')) throw new OpenAIError('blocked');
    const text = contents
      .filter((content) => content.type === 'output_text' && typeof content.text === 'string')
      .map((content) => content.text as string)
      .join('')
      .trim();
    if (!text) throw new OpenAIError('invalid_response');
    const usage = this.#usage(body);
    const model = typeof body.model === 'string' && MODEL_NAME.test(body.model) ? body.model : this.model;
    return { text, model, ...(usage && { usage }) };
  }

  /**
   * What OpenAI says the call used: the tokens it counted, not an estimate. Its output_tokens holds the reasoning
   * tokens too; here, as with Gemini, `outputTokens` is the reply alone and `thinkingTokens` the reasoning
   */
  #usage({ usage }: OpenAIResponse): ChatUsage | undefined {
    if (typeof usage !== 'object' || usage === null) return undefined;
    const inputTokens = count(field(usage, 'input_tokens'));
    const thinkingTokens = count(field(field(usage, 'output_tokens_details'), 'reasoning_tokens'));
    const outputTokens = Math.max(0, count(field(usage, 'output_tokens')) - thinkingTokens);
    const cachedInputTokens = count(field(field(usage, 'input_tokens_details'), 'cached_tokens'));
    const totalTokens = count(field(usage, 'total_tokens')) || inputTokens + outputTokens + thinkingTokens;
    return { inputTokens, outputTokens, thinkingTokens, cachedInputTokens, totalTokens };
  }
}
