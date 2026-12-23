/** /api/queenb: the chat with QueenB, when her ready-made answers have none for a message */
import type { StageNumber } from '../model/progress.ts';
import type { ClassTopic } from './class-topics.ts';

/** How long what the chat sends may be. The client's field takes `message` characters too */
export const QUEENB_CHAT_LIMITS = {
  /** One message of the player */
  message: 300,
  /** The earlier messages sent with it, the last ones */
  history: 6,
  /** Her reply, and each earlier message */
  reply: 600,
} as const;

export const CHAT_SPEAKERS = ['me', 'queenb'] as const;
export type ChatSpeaker = (typeof CHAT_SPEAKERS)[number];

/** An earlier message of the chat: the player's (`me`) or QueenB's */
export interface ChatTurn {
  from: ChatSpeaker;
  text: string;
}

/** Where the player is when they write: the map, the closet, or a stage of a unit */
export type ChatPlace =
  { kind: 'map' } | { kind: 'closet' } | { kind: 'stage'; stage: StageNumber; unitId: string };

/**
 * POST /api/queenb/chat. `lang` is the language of the page (a BCP 47 tag, such as he). Nothing of it is saved or
 * logged. 503 `chat_disabled` while the chat is off (QUEENB_CHAT_ENABLED), 429 `chat_rate_limited` after too many
 * messages, 503 `chat_unavailable` when no reply could be made: the client then answers with her ready-made line
 */
export interface QueenbChatRequest {
  message: string;
  history?: ChatTurn[];
  lang: string;
  place: ChatPlace;
}

/** Why the server answered with one of QueenB's fixed safety replies instead of asking the AI */
/** `concern`: what may be a real-life disclosure or may not; she says what to do, and asks */
export const QUEENB_SAFETY_KINDS = ['selfHarm', 'danger', 'personalInfo', 'concern'] as const;
export type QueenbSafetyKind = (typeof QUEENB_SAFETY_KINDS)[number];

export interface QueenbChatResponse {
  reply: string;
  /**
   * Set when the reply is a fixed safety reply written on the server, and no AI was asked. The client may show the
   * helplines with it: Eran 1201 for selfHarm, 105 for danger. A concern ends with a question, so the message it
   * answered may be sent back with the child's answer
   */
  safety?: QueenbSafetyKind;
  /** Only from a local development server (`npm run dev:chat`): how the reply was made. Never in production */
  debug?: QueenbChatDebug;
}

/**
 * How a reply was made, for a developer testing the chat locally. It holds what the server chose to send, never the
 * player's words: the context chosen, the intent and the estimated tokens
 */
export interface QueenbChatDebug {
  /**
   * `safety`: the server's fixed safety reply; `direct`: her direct answer from the game context (`intent` says
   * which), no AI asked and no AI token; `provider`: the provider's reply
   */
  source: 'safety' | 'direct' | 'provider';
  /** The provider's short name, such as `fake` */
  provider?: string;
  /**
   * How the context was chosen (QUEENB_CHAT_CONTEXT): `whole`, the same concise context for every message, with no
   * intent or mode; or `classified`, by the message's intent and mode
   */
  strategy?: 'whole' | 'classified';
  intent?: string;
  /** What kind of reply was asked for (the server's reply mode), such as safety_knowledge or personal_concern */
  mode?: string;
  /** How the student is addressed: as they chose, or 'unknown' */
  addressForm?: string;
  followUp?: boolean;
  /** The context lines sent */
  context?: string;
  /** How many turns of the history were sent, of how many received */
  historySent?: number;
  historyReceived?: number;
  /**
   * Estimated tokens: everything the server had, and what was sent, of the context, the history and the message;
   * `instructions` is her system instructions, sent with them
   */
  tokens?: { baseline: number; sent: number; savings: number; instructions?: number };
  /** Lines and turns the budget took out */
  dropped?: number;
  /** The model that wrote the reply, when the provider says, such as gemini-3.5-flash-lite */
  model?: string;
  /**
   * The class's topics the model found in the message (docs/class-topic-alerts.md), when it was asked: a student's
   * message, while the class topics are on. Names only. Only in the local trace, like all of `debug`
   */
  topics?: ClassTopic[];
  /**
   * The tokens the call used, as the AI service counted them: actual, not estimated like `tokens`. Only when the
   * provider says (the fake one does not)
   */
  usage?: {
    inputTokens: number;
    outputTokens: number;
    thinkingTokens?: number;
    /** Of inputTokens, those read from the provider's cache (OpenAI), which cost less */
    cachedInputTokens?: number;
    totalTokens?: number;
  };
}

/** In a 503 chat_unavailable of a local development server only (error.details): why there was no reply, a fixed code */
export interface QueenbChatUnavailableDetails {
  reason: string;
}
