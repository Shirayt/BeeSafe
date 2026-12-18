/** /api/units: the units the map shows, one unit, and saving a unit a teacher created */
import type { StoredUnit } from '../model/unit-record.ts';
import type { Unit } from '../unit/unit.generated.ts';

/** Class and deadline shown on a student's map, from an active assignment. */
export interface UnitAssignmentSummary {
  className: string;
  dueAt: string | null;
}

/** A unit as the API sends it. `mine` = the player asking created it */
export interface UnitView {
  unit: StoredUnit;
  mine: boolean;
  assignment?: UnitAssignmentSummary;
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
 * For students, all currently assigned units. For teachers, ready-made units use the requested language or their
 * original content as fallback; owned units always stay in the language in which they were authored.
 */
export interface ListUnitsResponse {
  units: UnitView[];
}

/** GET /api/units/:unitId, and the answer to POST /api/units */
export interface UnitResponse {
  unit: UnitView;
}

/**
 * POST /api/units: a unit in the template. The fields the site fills (id, mine and the like) are ignored, and so
 * are fields the template does not have. A unit that does not fit is a 422 `invalid_unit`, with the problems of
 * problems() in `details`
 */
export interface CreateUnitRequest {
  unit: Unit;
}
