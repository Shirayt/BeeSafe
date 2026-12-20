/**
 * An error the API answers on purpose, with its HTTP status and a code the client can act on. Anything thrown that
 * is not an AppError is a bug, and errorHandler answers it with 500.
 *
 * Every error response has one shape (ErrorBody): { "error": { "code": "unit_not_found", "message": "…" } }.
 * `code` is for code, in snake_case, and stays the same; `message` is for developers, in English, and may change.
 */
import type { ErrorBody, ErrorCode, RequestIssue } from '@beesafe/shared';

export type { ErrorBody, RequestIssue };

export class AppError extends Error {
  override name = 'AppError';
  readonly status: number;
  readonly code: ErrorCode;
  readonly details: unknown;

  constructor(
    status: number,
    code: ErrorCode,
    message: string,
    options: { details?: unknown; cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    this.status = status;
    this.code = code;
    this.details = options.details;
  }

  toBody(): ErrorBody {
    return {
      error: {
        code: this.code,
        message: this.message,
        ...(this.details !== undefined && { details: this.details }),
      },
    };
  }
}

/** 404: what the request names does not exist. `code` says what, such as `unit_not_found` */
export class NotFoundError extends AppError {
  override name = 'NotFoundError';

  constructor(code: ErrorCode, message: string) {
    super(404, code, message);
  }
}

/** 403: the player may not do this, such as publishing a unit someone else made */
export class ForbiddenError extends AppError {
  override name = 'ForbiddenError';

  constructor(code: ErrorCode, message: string) {
    super(403, code, message);
  }
}

/** 409: the request is fine, but the thing it changes is no longer as the client last saw it (or is not open to change) */
export class ConflictError extends AppError {
  override name = 'ConflictError';

  constructor(code: ErrorCode, message: string) {
    super(409, code, message);
  }
}

/** 422: the request is in the right shape, but what it holds cannot be used, such as a unit that does not fit the template */
export class UnprocessableError extends AppError {
  override name = 'UnprocessableError';

  constructor(code: ErrorCode, message: string, details?: unknown) {
    super(422, code, message, details === undefined ? {} : { details });
  }
}

/** 400: the request is not in the shape the endpoint takes. `details` lists every problem */
export class ValidationError extends AppError {
  override name = 'ValidationError';

  constructor(issues: RequestIssue[], message = 'The request is not valid') {
    super(400, 'invalid_request', message, { details: issues });
  }
}
