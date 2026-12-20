/** /api/units: the units the map shows, one unit, and saving a unit a teacher created */
import type { StoredUnit } from '../model/unit-record.ts';
import type { DraftCheckV5 } from '../unit/validate-draft-v5.ts';
import type { UnitV5 } from '../unit/unit-v5.ts';
import type { Swarm, TimeMachine, BeeKingdom, PhoneCase } from '../unit/unit-v5.ts';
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

/**
 * A unit as the API sends it when the server runs the version 5 demo (docs/phone-catalog.md, step 9d): the whole version 5
 * document, all four stages inside it, and nothing beside it. `revision` is the token an edit is made from, and only the
 * teacher who made the unit gets it
 */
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

/** PUT /api/units/:unitId in the version 5 demo: the whole new document, and the revision it was edited from */
export interface UpdateUnitRequest {
  unit: unknown;
  revision: string;
}
