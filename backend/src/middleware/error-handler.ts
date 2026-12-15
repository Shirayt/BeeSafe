import type { ErrorCode } from '@beesafe/shared';
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError, type ErrorBody } from '../errors/app-error.ts';

/** Answers every request that no route took: 404, in the shape of every error */
export const notFound: RequestHandler = (req, res) => {
  const body: ErrorBody = {
    error: { code: 'route_not_found', message: `There is no ${req.method} ${req.path}` },
  };
  res.status(404).json(body);
};

/* The errors Express's body parser throws (http-errors): a status, a type, and `expose` when the message may be
   shown to the client, which is so for every 4xx */
interface BodyParserError {
  status: number;
  type: string;
}
const isBodyParserError = (error: unknown): error is BodyParserError =>
  error instanceof Error &&
  'status' in error &&
  typeof error.status === 'number' &&
  'type' in error &&
  typeof error.type === 'string';

const BODY_ERRORS: Record<string, { status: number; code: ErrorCode; message: string } | undefined> = {
  'entity.parse.failed': { status: 400, code: 'invalid_json', message: 'The body is not valid JSON' },
  'entity.too.large': { status: 413, code: 'payload_too_large', message: 'The body is too large' },
  'encoding.unsupported': {
    status: 415,
    code: 'unsupported_encoding',
    message: 'The body encoding is not supported',
  },
  'charset.unsupported': {
    status: 415,
    code: 'unsupported_charset',
    message: 'The body charset is not supported',
  },
};

function toAppError(error: unknown): AppError | null {
  if (error instanceof AppError) return error;
  if (!isBodyParserError(error)) return null;
  const known = BODY_ERRORS[error.type];
  if (known) return new AppError(known.status, known.code, known.message, { cause: error });
  /* Any other problem with the request's body (it was cut off, for example) is the client's, not a bug */
  if (error.status >= 400 && error.status < 500)
    return new AppError(error.status, 'bad_request', 'The request body could not be read', { cause: error });
  return null;
}

/**
 * Turns every error into a response in one shape. An AppError gives its own status, code and message; anything
 * else is a bug, so it is logged with its stack and answered with 500, without its message, which may hold
 * details the client must not see. Must be the last middleware.
 */
export const errorHandler: ErrorRequestHandler = (error: unknown, req, res, next) => {
  /* Once the response has started it cannot become an error response: Express closes the connection */
  if (res.headersSent) {
    next(error);
    return;
  }
  const appError = toAppError(error);
  if (appError) {
    if (appError.status >= 500) req.log.error({ err: error }, appError.message);
    res.status(appError.status).json(appError.toBody());
    return;
  }
  req.log.error({ err: error }, 'Unexpected error');
  const body: ErrorBody = {
    error: { code: 'internal_error', message: 'Something went wrong on the server' },
  };
  res.status(500).json(body);
};
