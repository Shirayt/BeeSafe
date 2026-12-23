import { Router } from 'express';
import type { ClassLessonsController } from '../controllers/class-lessons.controller.ts';

/** Routes mounted after the teacher-only middleware. */
export const classLessonsRouter = (controller: ClassLessonsController): Router =>
  Router()
    .get('/:classId/lessons', controller.list)
    .post('/:classId/lessons', controller.create)
    .get('/:classId/lessons/:lessonId', controller.get)
    .patch('/:classId/lessons/:lessonId', controller.edit)
    .post('/:classId/lessons/:lessonId/rewrite', controller.rewrite);
