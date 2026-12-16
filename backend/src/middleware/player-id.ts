import type { RequestHandler, Response } from 'express';
import { z } from 'zod';
import { AppError } from '../errors/app-error.ts';

export const PLAYER_ID_HEADER = 'X-Player-Id';

declare module 'express-serve-static-core' {
  interface Locals {
    /** Set by the playerId middleware; read it with playerIdOf(res) */
    playerId?: string;
  }
}

const uuid = z.uuid();

/**
 * Reads the player's ID from X-Player-Id: a UUID the client makes once and keeps. Until there is login it tells
 * players apart; it is not security. A request without one, or with one that is not a UUID, is answered with 400.
 * It does not create the player: the services do that when they first need it.
 */
export const playerId: RequestHandler = (req, res, next) => {
  const id = req.get(PLAYER_ID_HEADER);
  if (!id) throw new AppError(400, 'missing_player_id', `The request has no ${PLAYER_ID_HEADER} header`);
  if (!uuid.safeParse(id).success)
    throw new AppError(400, 'invalid_player_id', `The ${PLAYER_ID_HEADER} header is not a UUID`);
  res.locals.playerId = id.toLowerCase();
  next();
};

/** The player's ID, in a route that uses the playerId middleware. In any other route it is a bug, so it throws */
export function playerIdOf(res: Response): string {
  const id = res.locals.playerId;
  if (id === undefined) throw new Error('playerIdOf() in a route without the playerId middleware');
  return id;
}
