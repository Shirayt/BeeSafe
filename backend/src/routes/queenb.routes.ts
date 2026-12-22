import { Router } from 'express';
import type { QueenbController } from '../controllers/queenb.controller.ts';

/** /api/queenb, for every player with a session */
export const queenbRouter = (queenb: QueenbController): Router => Router().post('/chat', queenb.chat);
