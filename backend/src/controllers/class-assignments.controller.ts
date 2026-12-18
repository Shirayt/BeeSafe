import type { RequestHandler } from 'express';
import { parseRequest } from '../http/parse-request.ts';
import { playerIdOf } from '../middleware/session.ts';
import { assignClassUnitBody, classParams, langQuery } from '../schemas/requests.ts';
import type { ClassAssignmentsService } from '../services/class-assignments.service.ts';

/** HTTP adapter for a teacher's classes and ready-made unit assignments. */
export class ClassAssignmentsController {
  readonly #classes: ClassAssignmentsService;

  constructor(classes: ClassAssignmentsService) {
    this.#classes = classes;
  }

  /** GET /api/teacher/classes?lang= */
  list: RequestHandler = async (req, res) => {
    const { query } = parseRequest(req, { query: langQuery });
    res.json(await this.#classes.list(playerIdOf(res), query.lang));
  };

  /** GET /api/teacher/classes/:classId/progress */
  progress: RequestHandler = async (req, res) => {
    const { params } = parseRequest(req, { params: classParams });
    res.json(await this.#classes.progress(playerIdOf(res), params.classId));
  };

  /** POST /api/teacher/classes/:classId/assignments */
  assign: RequestHandler = async (req, res) => {
    const { params, body } = parseRequest(req, { params: classParams, body: assignClassUnitBody });
    const result = await this.#classes.assign(playerIdOf(res), params.classId, body.unitId);
    res.status(result.outcome === 'assigned' ? 201 : 200).json(result);
  };
}
