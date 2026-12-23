import type { RequestHandler } from 'express';
import { parseRequest } from '../http/parse-request.ts';
import { playerIdOf } from '../middleware/session.ts';
import { classParams } from '../schemas/requests.ts';
import type { ClassInsightsService } from '../services/class-insights.service.ts';

/** HTTP adapter for the insights about a teacher's class. */
export class ClassInsightsController {
  readonly #insights: ClassInsightsService;

  constructor(insights: ClassInsightsService) {
    this.#insights = insights;
  }

  /** GET /api/teacher/classes/:classId/insights */
  insights: RequestHandler = async (req, res) => {
    const { params } = parseRequest(req, { params: classParams });
    res.json(await this.#insights.insights(playerIdOf(res), params.classId));
  };
}
