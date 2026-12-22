/**
 * QueenB's replies from Google Gemini (the Gemini API's generateContent), for local testing with synthetic messages
 * on the free tier. It is sent only what the service gives every provider (ChatInput): the system instructions as
 * Gemini's system instruction, and the guarded data (renderUserTurn) as the one user turn. The service still does
 * everything around it: the safety check before, the limits, the timeout and validateReply after.
 *
 * The key goes in the `x-goog-api-key` header, never in the URL, and no error here holds it, a message, a reply or
 * Google's own error text: every error is a GeminiError with a fixed `code`, which the service may log.
 */
import type { ChatInput, ChatProvider, ChatReply, ChatUsage } from './chat-provider.ts';
import { renderUserTurn } from './safety/instructions.ts';

/** A model of the free tier (Gemini API pricing, checked on 21/12/2026): stable, and free of charge on it */
export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';

/** The wait before the one retry after Google's own error: short, within the service's 15 seconds */
export const RETRY_DELAY_MS = 700;

/** How long the provider refuses at once after Google said the quota is used up, when Google says no time */
export const QUOTA_COOLDOWN_MS = 60_000;

/**
 * Why there is no reply, as a fixed code:
 * - `quota`: 429, the free tier's limit per minute or per day; `cooldown`: refused without a call, after a 429;
 * - `auth`: the key is wrong, blocked or not allowed (401, 403, or 400 about the key);
 * - `bad_request`: Google refused the request (400, 404 for an unknown model);
 * - `unavailable`: Google's error (5xx); `http`: any other status; `network`: no answer at all;
 * - `blocked`: Google's own safety filter stopped the prompt or the reply; `max_tokens`: the reply was cut off;
 * - `invalid_response`: no text, or not the shape the API documents.
 */
export type GeminiErrorCode =
  | 'quota'
  | 'cooldown'
  | 'auth'
  | 'bad_request'
  | 'unavailable'
  | 'http'
  | 'network'
  | 'blocked'
  | 'max_tokens'
  | 'invalid_response';

export class GeminiError extends Error {
  override name = 'GeminiError';
  readonly code: GeminiErrorCode;

  constructor(code: GeminiErrorCode) {
    super(`Gemini gave no reply: ${code}`);
    this.code = code;
  }
}

export type GeminiThinkingLevel = 'MINIMAL' | 'LOW' | 'MEDIUM';

export interface GeminiOptions {
  apiKey: string;
  /** DEFAULT_GEMINI_MODEL when unset */
  model?: string | undefined;
  /** For tests: the HTTP client, in place of the global fetch */
  fetch?: typeof fetch;
  now?: () => number;
  /** How much a Gemini 3 model thinks: MINIMAL by default */
  thinkingLevel?: GeminiThinkingLevel | undefined;
  /** How long to wait before trying again after Google's own error (5xx) */
  retryDelayMs?: number;
}

/* The part of generateContent's response this reads; everything is checked, since it comes from outside */
interface GeminiPart {
  text?: unknown;
  thought?: unknown;
}
interface GeminiResponse {
  candidates?: { content?: { parts?: GeminiPart[] }; finishReason?: unknown }[];
  promptFeedback?: { blockReason?: unknown };
  usageMetadata?: unknown;
  modelVersion?: unknown;
}

/** Gemini 3 and later take a thinking level; QueenB's short hints need the least thinking, and every token counts */
const takesThinkingLevel = (model: string): boolean => /^gemini-([3-9]|\d{2,})/.test(model);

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

/**
 * The fixed fields of Google's error body (google.rpc.Status): the reasons in its details, such as API_KEY_INVALID,
 * and the retry delay of a 429, in seconds. Its message is never read: it may quote the request
 */
async function errorFields(response: Response): Promise<{ reasons: string[]; retryDelay?: number }> {
  let details: unknown;
  try {
    details = ((await response.json()) as { error?: { details?: unknown } }).error?.details;
  } catch {
    return { reasons: [] };
  }
  const items = Array.isArray(details) ? (details as Record<string, unknown>[]) : [];
  const reasons = items.flatMap((item) => (typeof item.reason === 'string' ? [item.reason] : []));
  const delay = items
    .map((item) => (typeof item.retryDelay === 'string' ? /^(\d+(?:\.\d+)?)s$/.exec(item.retryDelay) : null))
    .find((match) => match !== null);
  return { reasons, ...(delay && { retryDelay: Number(delay[1]) }) };
}

const count = (value: unknown): number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0;

export class GeminiChatProvider implements ChatProvider {
  readonly name = 'gemini';
  readonly model: string;
  readonly #apiKey: string;
  readonly #fetch: typeof fetch;
  readonly #now: () => number;
  readonly #retryDelayMs: number;
  readonly #thinkingLevel: GeminiThinkingLevel;
  #quotaUntil = 0;

  constructor({
    apiKey,
    model = DEFAULT_GEMINI_MODEL,
    fetch: http = fetch,
    now = Date.now,
    retryDelayMs = RETRY_DELAY_MS,
    thinkingLevel = 'MINIMAL',
  }: GeminiOptions) {
    this.#thinkingLevel = thinkingLevel;
    this.#retryDelayMs = retryDelayMs;
    if (!apiKey) throw new Error('The Gemini provider needs GEMINI_API_KEY');
    if (!/^[\w.-]{1,80}$/.test(model)) throw new Error('GEMINI_MODEL is not a model name');
    this.#apiKey = apiKey;
    this.model = model;
    this.#fetch = http;
    this.#now = now;
  }

  async reply(input: ChatInput, signal: AbortSignal): Promise<ChatReply> {
    /* After a 429 the free tier refuses for a while: no call is spent learning that again */
    if (this.#now() < this.#quotaUntil) throw new GeminiError('cooldown');
    try {
      return await this.#call(input, signal);
    } catch (error) {
      /* Google's own error (5xx, often "overloaded") is tried once more, after a short wait, while the service still
         waits; nothing else is, and a 429 never */
      if (!(error instanceof GeminiError) || error.code !== 'unavailable' || signal.aborted) throw error;
      await waitFor(this.#retryDelayMs, signal);
      return this.#call(input, signal);
    }
  }

  async #call(input: ChatInput, signal: AbortSignal): Promise<ChatReply> {
    let response: Response;
    try {
      response = await this.#fetch(`${ENDPOINT}/${this.model}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': this.#apiKey },
        body: JSON.stringify(this.#body(input)),
        signal,
      });
    } catch {
      /* An abort is the service's own timeout: it is passed on, so the service sees why */
      if (signal.aborted) throw signal.reason as Error;
      throw new GeminiError('network');
    }
    if (!response.ok) throw await this.#httpError(response);
    let body: unknown;
    try {
      body = await response.json();
    } catch {
      if (signal.aborted) throw signal.reason as Error;
      throw new GeminiError('invalid_response');
    }
    return this.#read(body);
  }

  #body({ system, prompt, maxOutputTokens }: ChatInput) {
    return {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: renderUserTurn(prompt) }] }],
      generationConfig: {
        /* Thinking tokens count in it too: MINIMAL keeps them few */
        maxOutputTokens,
        ...(takesThinkingLevel(this.model) && { thinkingConfig: { thinkingLevel: this.#thinkingLevel } }),
      },
    };
  }

  async #httpError(response: Response): Promise<GeminiError> {
    /* Google's error body is read for its fixed fields only (status, reason, retry delay), never its message */
    const { reasons, retryDelay } = await errorFields(response);
    const { status } = response;
    if (status === 429) {
      const wait = retryDelay === undefined ? QUOTA_COOLDOWN_MS : Math.min(retryDelay * 1000, DAY_MS);
      this.#quotaUntil = this.#now() + wait;
      return new GeminiError('quota');
    }
    if (
      status === 401 ||
      status === 403 ||
      (status === 400 && reasons.some((reason) => reason.startsWith('API_KEY')))
    )
      return new GeminiError('auth');
    if (status === 400 || status === 404) return new GeminiError('bad_request');
    if (status >= 500) return new GeminiError('unavailable');
    return new GeminiError('http');
  }

  #read(json: unknown): ChatReply {
    if (typeof json !== 'object' || json === null) throw new GeminiError('invalid_response');
    const body = json as GeminiResponse;
    if (body.promptFeedback?.blockReason) throw new GeminiError('blocked');
    const candidate = Array.isArray(body.candidates) ? body.candidates[0] : undefined;
    if (!candidate) throw new GeminiError('invalid_response');
    const finish = candidate.finishReason;
    if (finish === 'MAX_TOKENS') throw new GeminiError('max_tokens');
    if (finish !== undefined && finish !== 'STOP') throw new GeminiError('blocked');
    const parts = Array.isArray(candidate.content?.parts) ? candidate.content.parts : [];
    /* Thought parts are the model's thinking, never QueenB's words */
    const text = parts
      .filter((part) => part.thought !== true && typeof part.text === 'string')
      .map((part) => part.text as string)
      .join('')
      .trim();
    if (!text) throw new GeminiError('invalid_response');
    const usage = this.#usage(body);
    const model =
      typeof body.modelVersion === 'string' && /^[\w.-]{1,80}$/.test(body.modelVersion)
        ? body.modelVersion
        : this.model;
    return { text, model, ...(usage && { usage }) };
  }

  /** What Gemini says the call used (usageMetadata): the tokens it counted, not an estimate */
  #usage({ usageMetadata: usage }: GeminiResponse): ChatUsage | undefined {
    if (typeof usage !== 'object' || usage === null) return undefined;
    const counts = usage as Record<string, unknown>;
    const inputTokens = count(counts.promptTokenCount);
    const outputTokens = count(counts.candidatesTokenCount);
    const thinkingTokens = count(counts.thoughtsTokenCount);
    const totalTokens = count(counts.totalTokenCount) || inputTokens + outputTokens + thinkingTokens;
    return { inputTokens, outputTokens, thinkingTokens, totalTokens };
  }
}
