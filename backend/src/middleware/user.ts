/* Who is asking. Sign-in is still open (Clerk or another option, Sara checks), so until it is chosen
   every request is the demo user. When sign-in is chosen, only this file changes: it reads the session
   and refuses requests without one. */
import type { NextFunction, Request, Response } from 'express';

export const DEMO_USER = 'demo';

export function demoUser(_req: Request, res: Response, next: NextFunction) {
  res.locals.userId = DEMO_USER;
  next();
}

export const userOf = (res: Response): string => res.locals.userId as string;
