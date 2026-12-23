import { Router } from 'express';
import type { ClassInsightsController } from '../controllers/class-insights.controller.ts';

/** Routes mounted after the teacher-only middleware. */
export const classInsightsRouter = (controller: ClassInsightsController): Router =>
  Router().get('/:classId/insights', controller.insights);
