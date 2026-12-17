import { Router, type ErrorRequestHandler, type RequestHandler } from 'express';
import { AuthUnavailableError } from '../auth/auth-unavailable-error.ts';
import type { AuthController } from '../controllers/auth.controller.ts';
import { AppError, ForbiddenError } from '../errors/app-error.ts';
import { PLAYER_ID_HEADER } from '../middleware/player-id.ts';

/**
 * The routes that work with the session cookie. A browser sends a cookie by itself, also when another site makes the
 * request, so a change is taken only from the client's own address (CSRF). `origin` is that address.
 */
export function authRouter(controller: AuthController, origin: string): Router {
  const protect: RequestHandler = (req, _res, next) => {
    if (req.get(PLAYER_ID_HEADER) !== undefined)
      throw new AppError(
        400,
        'invalid_request',
        `${PLAYER_ID_HEADER} is not taken here: the session says who is asking`,
      );
    if (!['GET', 'HEAD'].includes(req.method) && req.get('Origin') !== origin)
      throw new ForbiddenError('origin_forbidden', 'The request does not come from the BeeSafe site');
    next();
  };
  /* An error of Supabase or of the database may quote the credentials, so it never reaches the log as it is */
  const withoutSecrets: ErrorRequestHandler = (error: unknown, _req, _res, next) => {
    next(error instanceof AppError ? error : AuthUnavailableError.from(error));
  };
  return Router()
    .post('/auth/login', protect, controller.login)
    .post('/auth/logout', protect, controller.logout)
    .get('/auth/session', protect, controller.session)
    .put('/me/address-form', protect, controller.addressForm)
    .use(withoutSecrets);
}
