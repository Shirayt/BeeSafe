import { Router, type ErrorRequestHandler } from 'express';
import { AuthUnavailableError } from '../auth/auth-unavailable-error.ts';
import type { AuthController } from '../controllers/auth.controller.ts';
import { AppError } from '../errors/app-error.ts';
import { checkOrigin } from '../middleware/session.ts';

/**
 * The routes that work with the session cookie. A browser sends a cookie by itself, also when another site makes the
 * request, so a change is taken only from the client's own address (CSRF). `origin` is that address.
 */
export function authRouter(controller: AuthController, origin: string): Router {
  const protect = checkOrigin(origin);
  /* An error of Supabase or of the database may quote the credentials, so it never reaches the log as it is */
  const withoutSecrets: ErrorRequestHandler = (error: unknown, _req, _res, next) => {
    next(error instanceof AppError ? error : AuthUnavailableError.from(error));
  };
  return Router()
    .post('/auth/login', protect, controller.login)
    .post('/auth/logout', controller.authenticate, protect, controller.logout)
    .get('/auth/session', protect, controller.session)
    .put('/me/address-form', controller.authenticate, protect, controller.addressForm)
    .use(withoutSecrets);
}
