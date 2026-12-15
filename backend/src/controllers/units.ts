import type { Request, Response } from 'express';
import type { UnitsService } from '../services/units.ts';

export function unitsController(units: UnitsService) {
  return {
    async list(_req: Request, res: Response) {
      res.json(await units.list());
    },
    async get(req: Request<{ id: string }>, res: Response) {
      const unit = await units.get(req.params.id);
      if (!unit) return void res.status(404).json({ error: 'unit not found' });
      res.json(unit);
    },
  };
}
