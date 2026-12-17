import type { UserRole } from '@beesafe/shared';
import type { RequestHandler, Response } from 'express';
import { ForbiddenError } from '../errors/app-error.ts';

declare module 'express-serve-static-core' {
  interface Locals {
    playerId?: string;
    role?: UserRole;
  }
}

export const requireTeacher: RequestHandler = (_req, res, next) => {
  if (res.locals.role !== 'teacher')
    throw new ForbiddenError('teacher_required', 'This action requires a teacher account');
  next();
};

export const checkOrigin =
  (origin: string): RequestHandler =>
  (req, _res, next) => {
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && req.get('Origin') !== origin)
      throw new ForbiddenError('origin_forbidden', 'The request does not come from the BeeSafe site');
    next();
  };

export function playerIdOf(res: Response): string {
  if (!res.locals.playerId) throw new Error('Route is missing session authentication');
  return res.locals.playerId;
}

/** The role and player ID set by session authentication. */
export function unitViewerOf(res: Response) {
  const role = res.locals.role;
  if (!role) throw new Error('Route is missing session authentication');
  return { playerId: playerIdOf(res), role };
}
