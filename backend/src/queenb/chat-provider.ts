/**
 * What writes QueenB's replies: an AI service, or the fake one (fake-chat-provider.ts). The service
 * (services/queenb-chat.service.ts) knows only this interface, so a provider can be swapped in the container
 * without changing anything else.
 */
import type { OptimizedPrompt } from './optimizer/prompt.ts';

/**
 * What a provider is given: only the optimized prompt (chat-input.ts), which is all it may send. It holds the
 * message, the history kept and the context chosen, all scrubbed, and no answer of a game
 */
export interface ChatInput {
  /** The language to answer in, a BCP 47 tag such as he */
  lang: string;
  /** QueenB's system instructions (safety/instructions.ts): to be sent as the system prompt, never with the data */
  system: string;
  /** The data, guarded (safety/safety.ts guardPrompt); safety/instructions.ts renderUserTurn lays it out */
  prompt: OptimizedPrompt;
  /** The most tokens the reply may take */
  maxOutputTokens: number;
  /**
   * Whether the instructions ask for the class's topics on a last line (topic-line.ts). Only for a student's message,
   * while the class topics are on. A provider sends `system` as it is either way; the fake one answers the line
   */
  classifyTopics?: boolean;
}

/** The tokens a call used, as the AI service counted them (not an estimate). Not logged and not saved */
export interface ChatUsage {
  inputTokens: number;
  outputTokens: number;
  /** Tokens the model spent thinking, which are billed as output, when it says */
  thinkingTokens?: number;
  /** Of inputTokens, those the service read from its cache (OpenAI's prompt caching), which cost less */
  cachedInputTokens?: number;
  totalTokens?: number;
}

export interface ChatReply {
  text: string;
  /** What the reply cost, when the provider knows. Shown only in the local trace (QueenbChatDebug.usage) */
  usage?: ChatUsage;
  /** The model that wrote it, when the provider says: a fixed name, safe to show in the trace */
  model?: string;
}

export interface ChatProvider {
  /** A fixed short name, such as `fake`, safe to log */
  readonly name: string;
  /**
   * QueenB's reply. Throws when there is none; the service then answers 503 and drops the error, so its message
   * may hold anything. `signal` aborts the call when the service stops waiting
   */
  reply(input: ChatInput, signal: AbortSignal): Promise<ChatReply>;
}
