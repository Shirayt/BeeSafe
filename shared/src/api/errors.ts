/**
 * Every error the API answers has this shape: { "error": { "code": "unit_not_found", "message": "…" } }.
 * `code` is for code and never changes; `message` is for developers, in English, and may change.
 */
export interface ErrorBody {
  error: {
    code: ErrorCode;
    message: string;
    details?: unknown;
  };
}

/** Every error code the API answers with, so the client can handle each one */
export type ErrorCode =
  | 'invalid_credentials'
  | 'session_required'
  | 'login_rate_limited'
  | 'origin_forbidden'
  | 'auth_unavailable'
  | 'route_not_found'
  | 'invalid_json'
  | 'payload_too_large'
  | 'unsupported_encoding'
  | 'unsupported_charset'
  | 'bad_request'
  | 'invalid_request'
  | 'internal_error'
  | 'teacher_required'
  | 'class_not_found'
  | 'unit_not_found'
  | 'invalid_unit'
  | 'post_not_found'
  | 'not_your_unit'
  | 'unit_changed'
  | 'unit_published'
  | 'generation_failed'
  | 'generation_timeout'
  | 'generation_rate_limited'
  | 'generation_unavailable'
  | 'client_outdated'
  | 'invalid_date'
  | 'chat_disabled'
  | 'chat_rate_limited'
  | 'chat_unavailable'
  | 'lesson_not_found'
  | 'lesson_not_available'
  | 'lesson_conflict'
  | 'lesson_base_changed'
  | 'lesson_rate_limited'
  | 'lesson_busy'
  | 'lesson_rewrite_unavailable'
  | 'lesson_request_rejected';

/** One problem with a request, at its place: `body.title`, `params.stage`. The details of `invalid_request` */
export interface RequestIssue {
  path: string;
  message: string;
}
