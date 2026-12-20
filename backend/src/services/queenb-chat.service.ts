/**
 * The chat with QueenB: checks that it is on and within its limits, finds where the player is (the game context,
 * queenb/context/), chooses what to send within the token budget (queenb/chat-input.ts), asks the provider, and
 * checks the reply. Nothing of a message or a reply is logged or saved: the service has no repository and no logger,
 * and its errors carry fixed codes only. Choosing the context is not a safety check.
 */
import { QUEENB_CHAT_LIMITS, type QueenbChatRequest } from '@beesafe/shared';
import { AppError } from '../errors/app-error.ts';
import { buildChatInput } from '../queenb/chat-input.ts';
import type { ChatLimits } from '../queenb/chat-limits.ts';
import type { ChatProvider, ChatReply } from '../queenb/chat-provider.ts';
import type { ChatContextSource } from '../queenb/context/game-context-builder.ts';
import { TOKEN_BUDGET, type TokenBudget } from '../queenb/optimizer/prompt.ts';
import { ChatUnavailableError } from '../queenb/chat-unavailable-error.ts';
import type { UnitViewer } from './units.service.ts';

/** How long a reply is waited for before the client gets 503 and her ready-made line */
export const REPLY_TIMEOUT_MS = 15_000;

export interface QueenbChatDependencies {
  provider: ChatProvider;
  limits: ChatLimits;
  context: ChatContextSource;
  /** QUEENB_CHAT_ENABLED */
  enabled: boolean;
  now: () => Date;
  timeoutMs?: number;
  /** Estimated tokens for the context and history, and for the reply */
  budget?: TokenBudget;
}

export class QueenbChatService {
  readonly #provider: ChatProvider;
  readonly #limits: ChatLimits;
  readonly #context: ChatContextSource;
  readonly #enabled: boolean;
  readonly #now: () => Date;
  readonly #timeoutMs: number;
  readonly #budget: TokenBudget;

  constructor({
    provider,
    limits,
    context,
    enabled,
    now,
    timeoutMs = REPLY_TIMEOUT_MS,
    budget = TOKEN_BUDGET,
  }: QueenbChatDependencies) {
    this.#provider = provider;
    this.#limits = limits;
    this.#context = context;
    this.#enabled = enabled;
    this.#now = now;
    this.#timeoutMs = timeoutMs;
    this.#budget = budget;
  }

  /** 503 `chat_disabled` while the chat is off. The controller asks first, so that an off chat reads no request */
  checkEnabled(): void {
    if (!this.#enabled) throw new AppError(503, 'chat_disabled', 'The chat with QueenB is off');
  }

  /**
   * QueenB's reply to the player's message. 429 past the limits, 404 for a stage of a unit the player may not see,
   * 503 when there is no reply. The limit comes first, so a refused message reads nothing
   */
  async reply(viewer: UnitViewer, request: QueenbChatRequest): Promise<string> {
    this.checkEnabled();
    this.#limits.take(viewer.playerId, this.#now());
    const context = await this.#context.build(viewer, request.place, request.lang);
    const input = buildChatInput(request, context, this.#budget);
    let reply: ChatReply;
    try {
      const signal = AbortSignal.timeout(this.#timeoutMs);
      reply = await Promise.race([this.#provider.reply(input, signal), rejectOnAbort(signal)]);
    } catch (error) {
      throw ChatUnavailableError.from(error);
    }
    const text = typeof reply.text === 'string' ? reply.text.trim() : '';
    if (!text) throw new ChatUnavailableError('empty_reply');
    /* By code points, so that an emoji is not cut in half */
    return Array.from(text).slice(0, QUEENB_CHAT_LIMITS.reply).join('').trimEnd();
  }
}

/** Rejects when `signal` aborts, so that a provider that ignores it is not waited for */
const rejectOnAbort = (signal: AbortSignal): Promise<never> =>
  new Promise((_resolve, reject) => {
    signal.addEventListener(
      'abort',
      () => {
        reject(signal.reason as Error);
      },
      { once: true },
    );
  });
