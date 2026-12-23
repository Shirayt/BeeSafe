import { Router } from 'express';
import type { ClassTopicsController } from '../controllers/class-topics.controller.ts';

/** /api/me/topics: any signed-in player; the service keeps a student's only */
export const studentTopicsRouter = (controller: ClassTopicsController): Router =>
  Router().post('/', controller.record);

/** Mounted on /api/teacher/classes after the teacher-only middleware */
export const teacherTopicsRouter = (controller: ClassTopicsController): Router =>
  Router().get('/:classId/topics', controller.forClass);
