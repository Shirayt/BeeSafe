import { requireTeacher } from '../middleware/session.ts';
import { Router } from 'express';
import type { UnitsController } from '../controllers/units.controller.ts';

/** /api/units */
export const unitsRouter = (units: UnitsController): Router =>
  Router().get('/', units.list).post('/', requireTeacher, units.create).get('/:unitId', units.get);
