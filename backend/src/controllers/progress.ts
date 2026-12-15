import type { Request, Response } from 'express';
import { submissionProblems, type ProgressSubmission } from '../../../shared/unit.ts';
import type { ProgressService } from '../services/progress.ts';
import type { UnitsService } from '../services/units.ts';
import { userOf } from '../middleware/user.ts';

export function progressController(progress: ProgressService, units: UnitsService) {
  return {
    /* POST /api/progress: the result of one game, sent once when it ends */
    async save(req: Request, res: Response) {
      const problems = submissionProblems(req.body);
      if (problems.length) return void res.status(400).json({ error: 'invalid result', problems });
      const { unitId, gameId, result } = req.body as ProgressSubmission;
      const unit = await units.get(unitId);
      if (!unit?.games.some((g) => g.gameId === gameId))
        return void res.status(404).json({ error: 'no such game in this unit' });
      res.status(201).json(await progress.save({ userId: userOf(res), unitId, gameId, result }));
    },
    /* GET /api/progress: the student's own progress, for the map */
    async mine(_req: Request, res: Response) {
      res.json(await progress.forUser(userOf(res)));
    },
  };
}
