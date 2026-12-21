/** /api/units: the units the map shows, one unit, and saving a unit a teacher created */
import type { DraftCheckV5 } from '../unit/validate-draft-v5.ts';
import type { UnitV5 } from '../unit/unit-v5.ts';

/** Default unit for a teacher preview when no unit is selected. */
export const DEFAULT_UNIT_ID = 'stranger';

/** Class and deadline shown on a student's map, from an active assignment. */
export interface UnitAssignmentSummary {
  className: string;
  dueAt: string | null;
}

/**
 * GET /api/units?lang=he, and GET /api/units/:unitId?lang=he: the language of the interface; without it, the
 * default language. A ready-made unit comes in that language when it has an approved translation, and otherwise
 * in the language it was written in; a unit a teacher wrote always comes as written
 */
export interface ListUnitsQuery {
  lang?: string;
}

/** GET /api/units/:unitId?lang=ar (ListUnitsQuery) */
export type UnitQuery = ListUnitsQuery;

/**
 * POST /api/units/validate (teachers): checks a version 5 draft and saves nothing. The draft is content only: `id`, `n`,
 * `demo`, `mine` and `rich` are not the author's, and are reported as problems.
 */
export interface ValidateUnitRequest {
  unit: unknown;
}

/**
 * Always 200 when the check ran. `ok: false` lists the problems (each `{ path, code, params }`, as problemsV5 gives
 * them); `advice` is only given for a draft with none
 */
export type ValidateUnitResponse = DraftCheckV5;

/** The complete unit document. The owner receives the revision used to edit it. */
export interface UnitViewV5 {
  unit: UnitV5 & { id: string };
  mine: boolean;
  status?: 'draft' | 'review' | 'approved';
  revision?: string;
  assignment?: UnitAssignmentSummary;
}

/**
 * POST /api/units/:unitId/publish on the version 5 server: the teacher publishes their draft, from the revision their page
 * holds, so it can be assigned to their classes. It answers with the unit, now `approved` and read-only
 */
export interface PublishUnitRequest {
  revision: string;
}

/** PUT /api/units/:unitId in the v5 API: the whole new document, and the revision it was edited from */
export interface UpdateUnitRequest {
  unit: unknown;
  revision: string;
}
