/**
 * The chat with QueenB: checks that it is on and within its limits, finds where the player is (the game context,
 * queenb/context/), chooses what to send within the token budget (queenb/chat-input.ts), asks the provider, and
 * checks the reply. Before all of it, the safety check (queenb/safety/safety.ts) answers a disclosure with
 * QueenB's fixed reply, and no AI is asked. Nothing of a message or a reply is logged or saved: the service has no repository and no logger,
 * and its errors carry fixed codes only. Choosing the context is not a safety check: the optimizer's intents never
 * decide whether a message is safe.
 */
import {
  QUEENB_CHAT_LIMITS,
  type ClassTopic,
  type QueenbChatDebug,
  type QueenbChatRequest,
  type QueenbChatResponse,
} from '@beesafe/shared';
import { AppError } from '../errors/app-error.ts';
import { buildChatInput, type ContextStrategy } from '../queenb/chat-input.ts';
import { directAnswer } from '../queenb/answers/direct.ts';
import { CHAT_REQUEST_LIMITS, ChatLimits } from '../queenb/chat-limits.ts';
import type { ChatInput, ChatProvider, ChatReply } from '../queenb/chat-provider.ts';
import type { ChatContextSource } from '../queenb/context/game-context-builder.ts';
import type { GameContext } from '../queenb/context/game-context.ts';
import { estimateTokens, historyTokens, TOKEN_BUDGET, type TokenBudget } from '../queenb/optimizer/prompt.ts';
import { ChatUnavailableError } from '../queenb/chat-unavailable-error.ts';
import { screenRequest, validateReply } from '../queenb/safety/safety.ts';
import { splitTopicLine } from '../queenb/topic-line.ts';
import type { UnitViewer } from './unit-access.ts';

/** How long a reply is waited for before the client gets 503 and her ready-made line */
export const REPLY_TIMEOUT_MS = 15_000;

export interface QueenbChatDependencies {
  provider: ChatProvider;
  /** The messages the AI answers */
  limits: ChatLimits;
  /** Every message that reaches the game context, the direct answers too. CHAT_REQUEST_LIMITS by default */
  requestLimits?: ChatLimits;
  context: ChatContextSource;
  /** QUEENB_CHAT_ENABLED */
  enabled: boolean;
  now: () => Date;
  timeoutMs?: number;
  /** Estimated tokens for the context and history, and for the reply */
  budget?: TokenBudget;
  /** What a provider is sent with each message (QUEENB_CHAT_CONTEXT): whole by default */
  strategy?: ContextStrategy;
  /**
   * Adds `debug` to each reply: how it was made (QueenbChatDebug). Only the local development server turns it on
   * (scripts/local-login.ts); the container never does
   */
  debug?: boolean;
  /**
   * The class's topics (services/class-topics.service.ts). While it is on, a student's message asks the model for its
   * topics in the same call (queenb/topic-line.ts), and only their names are passed on. Unset or off: nothing is asked
   */
  topics?: TopicSink;
}

/** Where the topics the model found go: the class-topics service. Names only, never the message */
export interface TopicSink {
  readonly enabled: boolean;
  record(viewer: UnitViewer, topics: readonly ClassTopic[]): Promise<void>;
}

export class QueenbChatService {
  readonly #provider: ChatProvider;
  readonly #limits: ChatLimits;
  readonly #requestLimits: ChatLimits;
  readonly #context: ChatContextSource;
  readonly #enabled: boolean;
  readonly #now: () => Date;
  readonly #timeoutMs: number;
  readonly #budget: TokenBudget;
  readonly #strategy: ContextStrategy;
  readonly #debug: boolean;
  readonly #topics: TopicSink | undefined;

  constructor({
    provider,
    limits,
    requestLimits = new ChatLimits(CHAT_REQUEST_LIMITS),
    context,
    enabled,
    now,
    timeoutMs = REPLY_TIMEOUT_MS,
    budget = TOKEN_BUDGET,
    strategy = 'whole',
    debug = false,
    topics,
  }: QueenbChatDependencies) {
    this.#topics = topics;
    this.#provider = provider;
    this.#limits = limits;
    this.#requestLimits = requestLimits;
    this.#context = context;
    this.#enabled = enabled;
    this.#now = now;
    this.#timeoutMs = timeoutMs;
    this.#budget = budget;
    this.#strategy = strategy;
    this.#debug = debug;
  }

  /** 503 `chat_disabled` while the chat is off. The controller asks first, so that an off chat reads no request */
  checkEnabled(): void {
    if (!this.#enabled) throw new AppError(503, 'chat_disabled', 'The chat with QueenB is off');
  }

  /**
   * QueenB's reply to the player's message:
   * 1. the safety check: its fixed replies are not limited, since they cost nothing and a child who discloses
   *    something always gets the helplines;
   * 2. the request limit (429), before anything is read, then the game context (404 for a stage of a unit the
   *    player may not see);
   * 3. her direct answer, when the message is a question she answers from the context (queenb/answers/direct.ts):
   *    no AI, so not in the AI's limit;
   * 4. the AI's limit (429), the optimizer and the provider: 503 when there is no reply, or no safe one.
   */
  async reply(viewer: UnitViewer, request: QueenbChatRequest): Promise<QueenbChatResponse> {
    this.checkEnabled();
    const screened = screenRequest(request);
    if (screened.outcome === 'reply')
      return {
        reply: screened.reply,
        safety: screened.safety,
        ...(this.#debug && { debug: { source: 'safety' } satisfies QueenbChatDebug }),
      };
    if (screened.outcome === 'refuse') throw this.#unavailable('unsafe_request');
    this.#requestLimits.take(viewer.playerId, this.#now());
    const context = await this.#context.build(viewer, request.place, request.lang);
    const direct = directAnswer(request.message, context, request.lang);
    if (direct)
      return {
        reply: direct.text,
        /* The trace says a typing mistake was corrected, not which word: no words of the player */
        ...(this.#debug && {
          debug: this.#directTrace(
            request,
            context,
            direct.typo ? `${direct.kind} (typo corrected)` : direct.kind,
          ),
        }),
      };
    this.#limits.take(viewer.playerId, this.#now());
    /* The class's topics are asked for in the same call: a student's message, while they are on */
    const classify = viewer.role === 'student' && this.#topics?.enabled === true;
    const input = buildChatInput(screened.request, context, this.#budget, this.#strategy, classify);
    let reply: ChatReply;
    try {
      const signal = AbortSignal.timeout(this.#timeoutMs);
      reply = await Promise.race([this.#provider.reply(input, signal), rejectOnAbort(signal)]);
    } catch (error) {
      throw ChatUnavailableError.from(error, { expose: this.#debug });
    }
    /* The topics line is taken out of every reply, asked for or not, before anything reads it: never shown */
    const { text, topics } = splitTopicLine(typeof reply.text === 'string' ? reply.text : '');
    if (classify && topics.length > 0) await this.#record(viewer, topics);
    if (!text) throw this.#unavailable('empty_reply');
    /* By code points, so that an emoji is not cut in half */
    const shown = Array.from(text).slice(0, QUEENB_CHAT_LIMITS.reply).join('').trimEnd();
    /* Checked as it would be shown. Why it was refused is not kept: the code alone would not tell what it said */
    if (validateReply(shown, request.lang)) throw this.#unavailable('unsafe_reply');
    return {
      reply: shown,
      ...(this.#debug && {
        debug: { ...this.#trace(request, context, input, reply), ...(classify && { topics }) },
      }),
    };
  }

  /**
   * Passes the topics on. A failure to keep them never costs the child her reply: it is dropped, as a mark the device
   * fails to send is (docs/class-topic-alerts.md)
   */
  async #record(viewer: UnitViewer, topics: ClassTopic[]): Promise<void> {
    try {
      await this.#topics?.record(viewer, topics);
    } catch {
      /* Nothing to log: the service logs nothing of a message */
    }
  }

  /** 503 with a fixed reason, which the local development server also sends back for its trace */
  #unavailable(reason: string): ChatUnavailableError {
    return new ChatUnavailableError(reason, { expose: this.#debug });
  }

  /** How a direct answer was made: from the context, with no AI token, against what the AI would have been sent */
  #directTrace(request: QueenbChatRequest, context: GameContext, kind: string): QueenbChatDebug {
    const baseline =
      estimateTokens(JSON.stringify(context)) +
      historyTokens(request.history ?? []) +
      estimateTokens(request.message);
    return { source: 'direct', intent: kind, tokens: { baseline, sent: 0, savings: 1 } };
  }

  /** How a provider's reply was made: what was chosen and sent, against all the server had. No words of the player */
  #trace(
    request: QueenbChatRequest,
    context: GameContext,
    { prompt, system }: ChatInput,
    { usage, model }: ChatReply,
  ): QueenbChatDebug {
    const history = request.history ?? [];
    const baseline =
      estimateTokens(JSON.stringify(context)) + historyTokens(history) + estimateTokens(request.message);
    const sent = prompt.estimate.context + prompt.estimate.history + prompt.estimate.message;
    return {
      source: 'provider',
      provider: this.#provider.name,
      strategy: prompt.strategy ?? 'classified',
      /* With the whole context nothing was classified: the model decided what the message asks */
      ...(prompt.strategy !== 'whole' && {
        intent: prompt.intent,
        mode: prompt.mode,
        followUp: prompt.followUp,
      }),
      addressForm: context.addressForm ?? 'unknown',
      context: prompt.context,
      historySent: prompt.history.length,
      historyReceived: history.length,
      tokens: {
        baseline,
        sent,
        savings: baseline ? Math.round((1 - sent / baseline) * 100) / 100 : 0,
        instructions: estimateTokens(system),
      },
      dropped: prompt.dropped,
      /* What the service counted, apart from the estimate above */
      ...(model && { model }),
      ...(usage && { usage: { ...usage } }),
    };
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
