import type { ValidateUnitResponse } from '@beesafe/shared';
import type { ListUnitsResponse, UnitResponse } from '@beesafe/shared/legacy';
import type { RequestHandler } from 'express';
import { parseRequest } from '../../src/http/parse-request.ts';
import { playerIdOf, unitViewerOf } from '../../src/middleware/session.ts';
import {
  createUnitBody,
  validateUnitBody,
  langQuery,
  listUnitsQuery,
  unitParams,
} from '../../src/schemas/requests.ts';
import type { UnitsService } from '../services/units.service.ts';

/* The handlers are arrow functions, so a route can be given one without losing `this` */
export class UnitsController {
  readonly #units: UnitsService;

  constructor(units: UnitsService) {
    this.#units = units;
  }

  /** GET /api/units?lang= */
  list: RequestHandler = async (req, res) => {
    const { query } = parseRequest(req, { query: listUnitsQuery });
    res.json({ units: await this.#units.list(unitViewerOf(res), query.lang) } satisfies ListUnitsResponse);
  };

  /** GET /api/units/:unitId?lang= */
  get: RequestHandler = async (req, res) => {
    const { params, query } = parseRequest(req, { params: unitParams, query: langQuery });
    res.json({
      unit: await this.#units.get(unitViewerOf(res), params.unitId, query.lang),
    } satisfies UnitResponse);
  };

  /** POST /api/units → 201, with the new unit's address in Location */
  create: RequestHandler = async (req, res) => {
    const { body } = parseRequest(req, { body: createUnitBody });
    const unit = await this.#units.create(playerIdOf(res), body.unit);
    res
      .status(201)
      .location(`/api/units/${encodeURIComponent(unit.unit.id)}`)
      .json({ unit } satisfies UnitResponse);
  };

  /** POST /api/units/validate → 200 with `ok`, the problems and the advice, even for a draft that is not valid */
  validate: RequestHandler = (req, res) => {
    const { body } = parseRequest(req, { body: validateUnitBody });
    res.json(this.#units.validateDraft(body.unit) satisfies ValidateUnitResponse);
  };
}
