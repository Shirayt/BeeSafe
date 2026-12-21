import type { QueenbChatUnavailableDetails } from '@beesafe/shared';
import { safeReason } from '../auth/auth-unavailable-error.ts';
import { AppError } from '../errors/app-error.ts';

/**
 * 503: QueenB has no reply now, and the client answers with her ready-made line. `reason` is for the log only, and
 * is a fixed code, never a message: a provider's error may quote the player's message. So the error it comes from
 * is not kept as the cause either.
 */
export class ChatUnavailableError extends AppError {
  override name = 'ChatUnavailableError';
  readonly reason: string;

  /**
   * `expose`: the response says the reason too (details: QueenbChatUnavailableDetails), for the local development
   * server's trace only. The reason is a fixed code, so it holds no words of a message either way
   */
  constructor(reason: string, { expose = false } = {}) {
    super(503, 'chat_unavailable', 'QueenB cannot reply now', {
      ...(expose && { details: { reason } satisfies QueenbChatUnavailableDetails }),
    });
    this.reason = reason;
  }

  /** What is safe to log of a provider's error: its name and its code, such as `GeminiError:quota` */
  static from(error: unknown, options?: { expose?: boolean }): ChatUnavailableError {
    return new ChatUnavailableError(safeReason(error), options);
  }
}
