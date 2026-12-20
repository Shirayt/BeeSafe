/** Request and response shapes used by the v4 API fixtures. */
import type { UnitAssignmentSummary } from '../api/units.ts';
import type { StoredUnit } from '../model/unit-record.ts';
import type { BeeKingdom, PhoneCase, Swarm, TimeMachine } from './unit-v5.ts';
import type { Unit } from './unit.generated.ts';

/** A unit as the API sends it. `mine` = the player asking created it */
export interface UnitView {
  unit: StoredUnit;
  mine: boolean;
  assignment?: UnitAssignmentSummary;
  /**
   * Stage 1's phone case, in the language of `unit`, for a unit that has one. Version 5 of the template (s1) is not live
   * yet, so the case comes beside the unit and not in it; at the switch it is `unit.s1` (docs/phone-catalog.md)
   */
  phoneCase?: PhoneCase;
  /**
   * Stage 2's Bee Kingdom (version 5 `s2`), in the language of `unit`, for a unit that has it beside its template. A unit
   * with its own `s2` has no use for it. As the phone case, it is `unit.s2` at the switch to version 5
   */
  beeKingdom?: BeeKingdom;
  timeMachine?: TimeMachine;
  /** Stage 4's Swarm (version 5 `s4`), beside the unit like the others. A rich unit has one: its friend's gender and lesson are only here */
  swarm?: Swarm;
}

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
