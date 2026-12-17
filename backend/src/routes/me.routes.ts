import { Router } from 'express';
import type { MeController } from '../controllers/me.controller.ts';

/** /api/me */
export const meRouter = (me: MeController): Router =>
  Router()
    .get('/', me.get)
    .patch('/', me.update)
    .post('/visits', me.recordVisit)
    .get('/scores', me.listScores)
    .put('/scores/:unitId/:stage', me.saveScore)
    .delete('/units/:unitId/progress', me.resetUnit)
    .get('/units/:unitId/state/:key', me.getState)
    .put('/units/:unitId/state/:key', me.saveState);
