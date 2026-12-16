/** /api/units: the units the map shows, one unit, and saving a unit a teacher created */
import type { StoredUnit } from '../model/unit-record.ts';
import type { Unit } from '../unit/unit.generated.ts';

/** A unit as the API sends it. `mine` = the player asking created it */
export interface UnitView {
  unit: StoredUnit;
  mine: boolean;
}

/** GET /api/units?lang=he: the language of the interface; without it, the default language */
export interface ListUnitsQuery {
  lang?: string;
}

/**
 * The ready-made units and the player's own, in that language, in that order. When none is in that language,
 * the ones in the default language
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
