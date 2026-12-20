/** /api/queenb: the chat with QueenB, when her ready-made answers have none for a message */
import type { StageNumber } from '../model/progress.ts';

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

export interface QueenbChatResponse {
  reply: string;
}
