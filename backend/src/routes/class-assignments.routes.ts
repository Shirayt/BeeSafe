import { Router } from 'express';
import type { ClassAssignmentsController } from '../controllers/class-assignments.controller.ts';

export const classAssignmentsRouter = (controller: ClassAssignmentsController): Router =>
  Router().get('/', controller.list).post('/:classId/assignments', controller.assign);
