import { Router } from 'express';
import type { UnitsController } from '../controllers/units.controller.ts';
import { playerId } from '../middleware/player-id.ts';

/** /api/units */
export const unitsRouter = (units: UnitsController): Router =>
  Router().use(playerId).get('/', units.list).post('/', units.create).get('/:unitId', units.get);
