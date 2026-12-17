/**
 * The one way the app calls the API: JSON in and out, the session cookie on same-origin requests, and every failure as an
 * ApiError with the API's error code, so a component can act on `error.code` without reading responses itself.
 */
import type { ErrorBody, ErrorCode } from '@beesafe/shared';
import { notifySessionExpired, privateDataGeneration } from './session-boundary.ts';

export const API_BASE = '/api';

/**
 * The codes an ApiError can have: the API's own, and two the client gives when there is no API answer to read:
 * `network_error` (no answer: offline, the server is down) and `unexpected_response` (an answer that is not the
 * API's, such as a proxy's error page)
 */
export type ApiErrorCode = ErrorCode | 'network_error' | 'unexpected_response';

export class ApiError extends Error {
  override name = 'ApiError';
  /** The HTTP status, or 0 when there was no answer */
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details: unknown;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    options: { details?: unknown; cause?: unknown } = {},
  ) {
    super(message, { cause: options.cause });
    this.status = status;
    this.code = code;
    this.details = options.details;
  }
}

/** True for an ApiError with this status or code: isApiError(error, 404), isApiError(error, 'unit_not_found') */
export function isApiError(error: unknown, statusOrCode?: number | ApiErrorCode): error is ApiError {
  if (!(error instanceof ApiError)) return false;
  if (statusOrCode === undefined) return true;
  return typeof statusOrCode === 'number' ? error.status === statusOrCode : error.code === statusOrCode;
}

const isErrorBody = (value: unknown): value is ErrorBody =>
  typeof value === 'object' &&
  value !== null &&
  'error' in value &&
  typeof value.error === 'object' &&
  value.error !== null &&
  'code' in value.error &&
  typeof value.error.code === 'string';

async function errorOf(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => null);
  if (isErrorBody(body)) {
    const { code, message, details } = body.error;
    return new ApiError(response.status, code, message, details === undefined ? {} : { details });
  }
  return new ApiError(
    response.status,
    'unexpected_response',
    `${String(response.status)} ${response.statusText}`,
  );
}

export interface RequestOptions {
  body?: unknown;
  /** From TanStack Query, so a request no one waits for any more is cancelled */
  signal?: AbortSignal | undefined;
  /** The body's media type; JSON unless an endpoint takes a type of its own (merge patch) */
  contentType?: string;
}

/** Sends a request to the API and returns its JSON, or undefined for 204. Throws ApiError, or the abort */
export async function request<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
  const { body, signal, contentType = 'application/json' } = options;
  const generation = privateDataGeneration();
  const checkSession = () => {
    if (generation !== privateDataGeneration()) throw new DOMException('Session changed', 'AbortError');
  };
  const headers: Record<string, string> = { Accept: 'application/json' };

  if (body !== undefined) headers['Content-Type'] = contentType;
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      credentials: 'same-origin',
      cache: 'no-store',
      ...(body !== undefined && { body: JSON.stringify(body) }),
      ...(signal && { signal }),
    });
  } catch (error) {
    /* A cancelled request is not a failure: TanStack Query expects the abort as it is */
    if (signal?.aborted) throw error;
    checkSession();
    throw new ApiError(0, 'network_error', 'The server could not be reached', { cause: error });
  }
  checkSession();
  if (!response.ok) {
    const error = await errorOf(response);
    checkSession();
    if (error.code === 'session_required' && !path.startsWith('/auth/')) notifySessionExpired();
    throw error;
  }
  if (response.status === 204) return undefined as T;
  let json: unknown;
  try {
    json = await response.json();
  } catch (error) {
    throw new ApiError(response.status, 'unexpected_response', 'The answer is not JSON', { cause: error });
  }
  checkSession();
  return json as T;
}

/** A path segment from a value: an ID with any character in it stays one segment */
export const segment = (value: string | number): string => encodeURIComponent(String(value));
