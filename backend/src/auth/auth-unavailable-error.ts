import { AppError } from '../errors/app-error.ts';

const SAFE = /^[\w-]{1,60}$/;

/**
 * 503: login cannot work now, through no fault of the user. `reason` is for the log only (errorHandler logs it, the
 * response does not have it). It is a fixed code, never a message: an error of Supabase or of the database may quote
 * the ID number's digest, the alias or the password in its message.
 */
export class AuthUnavailableError extends AppError {
  override name = 'AuthUnavailableError';
  readonly reason: string;

  constructor(reason: string) {
    super(503, 'auth_unavailable', 'Login is not available now');
    this.reason = reason;
  }

  /** What is safe to log of an unexpected error: its name and its code, such as `PostgresError:42P01` */
  static from(error: unknown): AuthUnavailableError {
    return new AuthUnavailableError(safeReason(error));
  }
}

/** The name and the code of an error, without its message */
export function safeReason(error: unknown): string {
  if (!(error instanceof Error)) return 'unknown';
  const code = 'code' in error ? String(error.code) : '';
  return [error.name, code].filter((part) => SAFE.test(part)).join(':') || 'unknown';
}
