import { isApiError } from '../../../api/http.ts';

const KNOWN = [
  'lesson_not_found',
  'lesson_not_available',
  'lesson_conflict',
  'lesson_base_changed',
  'lesson_rate_limited',
  'lesson_busy',
  'lesson_rewrite_unavailable',
  'lesson_request_rejected',
] as const;

export type LessonError = (typeof KNOWN)[number] | 'general';

/**
 * Which text says what went wrong. `sentRequest`: the server refuses a request with an email, a link or a long number
 * as not valid, and nothing else these pages send can be
 */
export function lessonErrorOf(error: unknown, sentRequest = false): LessonError {
  if (sentRequest && isApiError(error, 'invalid_request')) return 'lesson_request_rejected';
  return KNOWN.find((code) => isApiError(error, code)) ?? 'general';
}
