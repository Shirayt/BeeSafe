import type { SessionResponse } from '@beesafe/shared';
import type { CookieOptions, Request, RequestHandler } from 'express';
import type { z } from 'zod';
import { AuthUnavailableError } from '../auth/auth-unavailable-error.ts';
import { AppError } from '../errors/app-error.ts';
import { playerIdOf } from '../middleware/session.ts';
import { addressFormBody, loginBody } from '../schemas/requests.ts';
import type { AuthService } from '../services/auth.service.ts';

/* In place of parseRequest, whose answer lists every problem: one of them could repeat what was typed, such as an ID
   number sent as the name of a field */
function bodyOf<T>(req: Request, schema: z.ZodType<T>): T {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) throw new AppError(400, 'invalid_request', 'Invalid request body');
  return parsed.data;
}

/** /api/auth and /api/me/address-form: login, logout, and who is signed in. The session is in a cookie only */
export class AuthController {
  readonly #auth: AuthService;
  readonly #name: string;
  readonly #options: CookieOptions;

  /** `secure`: the cookie goes over HTTPS only. Off in development, which runs on http */
  constructor(auth: AuthService, secure: boolean) {
    this.#auth = auth;
    /* Browsers keep a __Host- cookie only when it is Secure and for this host alone, so no other site can set it */
    this.#name = secure ? '__Host-beesafe' : 'beesafe';
    this.#options = { httpOnly: true, sameSite: 'lax', secure, path: '/' };
  }

  /* The session in the request's cookie; null when there is none, or more than one */
  #token(req: Request): string | null {
    const prefix = this.#name + '=';
    const matches = req.headers.cookie
      ?.split(';')
      .map((part) => part.trim())
      .filter((part) => part.startsWith(prefix));
    if (matches?.length !== 1) return null;
    const value = matches[0]?.slice(prefix.length);
    return value && /^[\w-]{43}$/.test(value) ? value : null;
  }

  /** Resolve the active account on each protected request. */
  authenticate: RequestHandler = async (req, res, next) => {
    try {
      const { playerId, user } = await this.#auth.session(this.#token(req));
      res.locals.playerId = playerId;
      res.locals.role = user.role;
    } catch (error) {
      throw error instanceof AppError ? error : AuthUnavailableError.from(error);
    }
    next();
  };

  /** POST /api/auth/login */
  login: RequestHandler = async (req, res) => {
    /* Before the body is read, so that wrong requests count too */
    this.#auth.checkIp(req.ip ?? 'unknown');
    const { token, user } = await this.#auth.login(bodyOf(req, loginBody), this.#token(req));
    res.cookie(this.#name, token, this.#options).json(user satisfies SessionResponse);
  };

  /** POST /api/auth/logout → 204, also when nobody was signed in */
  logout: RequestHandler = async (req, res) => {
    await this.#auth.logout(this.#token(req));
    res.clearCookie(this.#name, this.#options).status(204).end();
  };

  /** GET /api/auth/session */
  session: RequestHandler = async (req, res) => {
    const { user } = await this.#auth.session(this.#token(req));
    res.json(user satisfies SessionResponse);
  };

  /** PUT /api/me/address-form */
  addressForm: RequestHandler = async (req, res) => {
    const { addressForm } = bodyOf(req, addressFormBody);
    const user = await this.#auth.setAddressForm(playerIdOf(res), addressForm);
    res.json(user satisfies SessionResponse);
  };
}
