import { Router } from 'express';
import { progressController } from '../controllers/progress.ts';
import { unitsController } from '../controllers/units.ts';
import type { ProgressService } from '../services/progress.ts';
import type { UnitsService } from '../services/units.ts';

export function apiRoutes({ units, progress }: { units: UnitsService; progress: ProgressService }) {
  const unitsC = unitsController(units);
  const progressC = progressController(progress, units);
  return Router()
    .get('/units', unitsC.list)
    .get('/units/:id', unitsC.get)
    .get('/progress', progressC.mine)
    .post('/progress', progressC.save);
}
