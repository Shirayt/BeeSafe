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

  constructor(reason: string) {
    super(503, 'chat_unavailable', 'QueenB cannot reply now');
    this.reason = reason;
  }

  /** What is safe to log of a provider's error: its name and its code, such as `APIError:429` */
  static from(error: unknown): ChatUnavailableError {
    return new ChatUnavailableError(safeReason(error));
  }
}
