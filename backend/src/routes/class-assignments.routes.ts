import { Router } from 'express';
import type { ClassAssignmentsController } from '../controllers/class-assignments.controller.ts';

/** Routes mounted after the teacher-only middleware. */
export const classAssignmentsRouter = (controller: ClassAssignmentsController): Router =>
  Router().get('/', controller.list).post('/:classId/assignments', controller.assign);
