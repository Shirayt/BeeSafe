import type { GenerateUnitResponse, UnitViewV5, ValidateUnitResponse } from '@beesafe/shared';
import type { RequestHandler } from 'express';
import { parseRequest } from '../http/parse-request.ts';
import { unitViewerOf } from '../middleware/session.ts';
import {
  generateUnitBody,
  langQuery,
  listUnitsQuery,
  publishUnitBody,
  unitParams,
  updateUnitBody,
  validateUnitBody,
} from '../schemas/requests.ts';
import type { UnitsHandlers } from '../routes/units.routes.ts';
import type { DraftWriter } from '../generation/setup.ts';
import type { UnitsV5Catalog } from '../services/units-v5-catalog.service.ts';

interface ListV5Response {
  units: UnitViewV5[];
}

/** The answers of the version 5 demo: the same paths and shapes as UnitsController, with the whole version 5 unit in `unit` */
interface UnitV5Response {
  unit: UnitViewV5;
}

/* The handlers are arrow functions, so a route can be given one without losing `this` */
export class UnitsV5Controller implements UnitsHandlers {
  readonly #units: UnitsV5Catalog;
  readonly #generation: DraftWriter;

  constructor(units: UnitsV5Catalog, generation: DraftWriter) {
    this.#units = units;
    this.#generation = generation;
  }

  /** GET /api/units?lang= */
  list: RequestHandler = async (req, res) => {
    const { query } = parseRequest(req, { query: listUnitsQuery });
    res.json({ units: await this.#units.list(unitViewerOf(res), query.lang) } satisfies ListV5Response);
  };

  /** GET /api/units/:unitId?lang= */
  get: RequestHandler = async (req, res) => {
    const { params, query } = parseRequest(req, { params: unitParams, query: langQuery });
    res.json({
      unit: await this.#units.get(unitViewerOf(res), params.unitId, query.lang),
    } satisfies UnitV5Response);
  };

  /** POST /api/units → 201, with the new unit's address in Location */
  create: RequestHandler = async (req, res) => {
    const { body } = parseRequest(req, { body: validateUnitBody });
    const created = await this.#units.create(unitViewerOf(res), body.unit);
    res
      .status(201)
      .location(`/api/units/${encodeURIComponent(created.unit.id)}`)
      .json({ unit: created } satisfies UnitV5Response);
  };

  /** PUT /api/units/:unitId: replaces the teacher's draft, from the revision they opened */
  update: RequestHandler = async (req, res) => {
    const { params, body } = parseRequest(req, { params: unitParams, body: updateUnitBody });
    res.json({
      unit: await this.#units.update(unitViewerOf(res), params.unitId, body.unit, body.revision),
    } satisfies UnitV5Response);
  };

  /** POST /api/units/:unitId/publish: the teacher's draft becomes approved and read-only, and can be assigned */
  publish: RequestHandler = async (req, res) => {
    const { params, body } = parseRequest(req, { params: unitParams, body: publishUnitBody });
    res.json({
      unit: await this.#units.publish(unitViewerOf(res), params.unitId, body.revision),
    } satisfies UnitV5Response);
  };

  /** POST /api/units/validate */
  validate: RequestHandler = (req, res) => {
    const { body } = parseRequest(req, { body: validateUnitBody });
    res.json(this.#units.validateDraft(body.unit) satisfies ValidateUnitResponse);
  };

  /** POST /api/units/generate: a draft to review. Saves nothing: the teacher saves it with POST /api/units */
  generate: RequestHandler = async (req, res) => {
    const { body } = parseRequest(req, { body: generateUnitBody });
    res.json(
      (await this.#generation.generate(unitViewerOf(res).playerId, body)) satisfies GenerateUnitResponse,
    );
  };
}
