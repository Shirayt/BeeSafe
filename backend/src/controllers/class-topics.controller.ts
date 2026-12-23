import type { RequestHandler } from 'express';
import { parseRequest } from '../http/parse-request.ts';
import { playerIdOf, unitViewerOf } from '../middleware/session.ts';
import { classParams, recordTopicsBody } from '../schemas/requests.ts';
import type { ClassTopicsService } from '../services/class-topics.service.ts';

/** HTTP adapter for the class's topics (docs/class-topic-alerts.md) */
export class ClassTopicsController {
  readonly #topics: ClassTopicsService;

  constructor(topics: ClassTopicsService) {
    this.#topics = topics;
  }

  /**
   * POST /api/me/topics: the topics of one message to QueenB. 204 whatever was kept, so the answer tells the device
   * nothing: not whether the feature is on, nor whether the student is in a class
   */
  record: RequestHandler = async (req, res) => {
    const { body } = parseRequest(req, { body: recordTopicsBody });
    await this.#topics.record(unitViewerOf(res), body.topics);
    res.status(204).end();
  };

  /** GET /api/teacher/classes/:classId/topics */
  forClass: RequestHandler = async (req, res) => {
    const { params } = parseRequest(req, { params: classParams });
    res.json(await this.#topics.forClass(playerIdOf(res), params.classId));
  };
}
