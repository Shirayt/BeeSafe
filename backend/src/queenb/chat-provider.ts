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
  prompt: OptimizedPrompt;
  /** The most tokens the reply may take */
  maxOutputTokens: number;
}

export interface ChatReply {
  text: string;
  /** What the reply cost, when the provider knows. For the token budget to come; not logged and not saved */
  usage?: { inputTokens: number; outputTokens: number };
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
