import type { RequestHandler, Response } from 'express';
import { parseRequest } from '../http/parse-request.ts';
import { playerIdOf, unitViewerOf } from '../middleware/session.ts';
import {
  classLessonParams,
  classLessonsQuery,
  classParams,
  createClassLessonBody,
  editClassLessonBody,
  lessonAvailabilityQuery,
  rewriteClassLessonBody,
} from '../schemas/requests.ts';
import type { ClassLessonsService } from '../services/class-lessons.service.ts';

/** HTTP adapter for the lessons of a teacher's class. */
export class ClassLessonsController {
  readonly #lessons: ClassLessonsService;

  constructor(lessons: ClassLessonsService) {
    this.#lessons = lessons;
  }

  /** GET /api/teacher/classes/:classId/lessons */
  list: RequestHandler = async (req, res) => {
    const { params, query } = parseRequest(req, { params: classParams, query: classLessonsQuery });
    res.json(await this.#lessons.list(playerIdOf(res), params.classId, query));
  };

  /** GET /api/teacher/classes/:classId/lessons/availability */
  availability: RequestHandler = async (req, res) => {
    const { params, query } = parseRequest(req, { params: classParams, query: lessonAvailabilityQuery });
    res.json(await this.#lessons.availability(playerIdOf(res), params.classId, query));
  };

  /** POST /api/teacher/classes/:classId/lessons */
  create: RequestHandler = async (req, res) => {
    const { params, body } = parseRequest(req, { params: classParams, body: createClassLessonBody });
    await answerUnlessClosed(res, 201, (signal) =>
      this.#lessons.create(unitViewerOf(res), params.classId, body, signal),
    );
  };

  /** GET /api/teacher/classes/:classId/lessons/:lessonId */
  get: RequestHandler = async (req, res) => {
    const { params } = parseRequest(req, { params: classLessonParams });
    res.json(await this.#lessons.get(playerIdOf(res), params.classId, params.lessonId));
  };

  /** PATCH /api/teacher/classes/:classId/lessons/:lessonId */
  edit: RequestHandler = async (req, res) => {
    const { params, body } = parseRequest(req, { params: classLessonParams, body: editClassLessonBody });
    res.json(await this.#lessons.saveEdits(playerIdOf(res), params.classId, params.lessonId, body));
  };

  /** POST /api/teacher/classes/:classId/lessons/:lessonId/rewrite */
  rewrite: RequestHandler = async (req, res) => {
    const { params, body } = parseRequest(req, { params: classLessonParams, body: rewriteClassLessonBody });
    await answerUnlessClosed(res, 200, (signal) =>
      this.#lessons.rewrite(unitViewerOf(res), params.classId, params.lessonId, body, signal),
    );
  };
}

/**
 * Answers with what `work` gives. When the client leaves first, the signal stops the work, and there is no one to answer:
 * what the work then throws is not an error
 */
async function answerUnlessClosed(
  res: Response,
  status: number,
  work: (signal: AbortSignal) => Promise<unknown>,
): Promise<void> {
  const left = new AbortController();
  const onClose = () => {
    if (!res.writableFinished) left.abort();
  };
  /* The client may have left while the session was checked */
  if (res.destroyed) onClose();
  res.on('close', onClose);
  try {
    const answer = await work(left.signal);
    if (!left.signal.aborted) res.status(status).json(answer);
  } catch (error) {
    if (!left.signal.aborted) throw error;
  } finally {
    res.off('close', onClose);
  }
}
