import {
  DEFAULT_LANG,
  isRecord,
  parseUnit,
  upgrade,
  withoutUnknownFields,
  type UnitAssignmentSummary,
  type UserRole,
  type UnitRecord,
  type UnitView,
} from '@beesafe/shared';
import { NotFoundError, UnprocessableError } from '../errors/app-error.ts';
import type { FeedRepository } from '../repositories/feed.repository.ts';
import type { Repositories } from '../repositories/repositories.ts';
import type { UnitsRepository } from '../repositories/units.repository.ts';

/* Fields of the template that the site fills, never the one who writes the unit: they are dropped from a new unit */
const SITE_FIELDS = ['id', 'mine', 'demo', 'rich', 'n'] as const;

export const toUnitView = ({ unit, createdBy }: UnitRecord, playerId: string): UnitView => ({
  unit,
  mine: createdBy === playerId,
});

/** The authenticated player used for unit authorization. */
export interface UnitViewer {
  playerId: string;
  role: UserRole;
}

export class UnitsService {
  readonly #units: UnitsRepository;
  readonly #feed: FeedRepository;

  readonly #assignments: Repositories['assignments'];

  constructor({ units, feed, assignments }: Pick<Repositories, 'units' | 'feed' | 'assignments'>) {
    this.#units = units;
    this.#feed = feed;
    this.#assignments = assignments;
  }

  /**
   * Students see currently assigned units. Teachers see ready-made and owned units in `lang`, with the existing
   * default-language fallback.
   */
  async list(viewer: UnitViewer, lang: string = DEFAULT_LANG): Promise<UnitView[]> {
    const { playerId, role } = viewer;
    if (role === 'student') {
      const assignments = await this.activeStudentUnits(playerId);
      const views = await Promise.all(
        [...assignments].map(async ([id, assignment]) => {
          const record = await this.#units.findById(id, lang);
          return record ? { ...toUnitView(record, playerId), assignment } : null;
        }),
      );
      return views.filter((view) => view !== null);
    }
    const visible = await this.#units.listForPlayer(playerId, lang);
    const inLang = (wanted: string) => visible.filter(({ unit }) => unit.lang === wanted);
    const own = inLang(lang);
    return (own.length ? own : inLang(DEFAULT_LANG)).map((record) => toUnitView(record, playerId));
  }

  /** One entry per unit, keeping the earliest active assignment if it appears in several classes. */
  async activeStudentUnits(playerId: string): Promise<Map<string, UnitAssignmentSummary>> {
    const result = new Map<string, UnitAssignmentSummary>();
    for (const { unitId, className, dueAt } of await this.#assignments.listActiveByStudent(playerId)) {
      if (!result.has(unitId)) result.set(unitId, { className, dueAt });
    }
    return result;
  }

  /**
   * A direct unit read uses the same assignment or teacher-preview access as gameplay. With `lang`, a ready-made
   * unit comes in that language when it has it (UnitsRepository.findById)
   */
  async get(viewer: UnitViewer, unitId: string, lang?: string): Promise<UnitView> {
    if (viewer.role === 'student') {
      const assignment = (await this.activeStudentUnits(viewer.playerId)).get(unitId);
      if (!assignment) throw new NotFoundError('unit_not_found', 'Unit not found');
      return { ...toUnitView(await this.require(unitId, lang), viewer.playerId), assignment };
    }
    const record = await this.require(unitId, lang);
    if (!record.createdBy || record.createdBy === viewer.playerId || (await this.#feed.hasSharedUnit(unitId)))
      return toUnitView(record, viewer.playerId);
    throw new NotFoundError('unit_not_found', 'Unit not found');
  }

  /** Check the same access rule for progress and selection as for a direct unit read. */
  async requireVisible(viewer: UnitViewer, unitId: string): Promise<void> {
    await this.get(viewer, unitId);
  }

  /** The unit, or NotFoundError. For the services that work in a unit; with `lang`, in that language if it has it */
  async require(unitId: string, lang?: string): Promise<UnitRecord> {
    const record = await this.#units.findById(unitId, lang);
    if (!record) throw new NotFoundError('unit_not_found', `There is no unit "${unitId}"`);
    return record;
  }

  /**
   * Saves a unit the player wrote. As the unit creation page did: upgraded to the current template, without the
   * fields the template does not have and those the site fills, then checked. One that does not fit is a 422 with
   * every problem
   */
  async create(playerId: string, input: unknown): Promise<UnitView> {
    const cleaned = withoutUnknownFields(upgrade(input));
    if (isRecord(cleaned)) for (const field of SITE_FIELDS) Reflect.deleteProperty(cleaned, field);
    const parsed = parseUnit(cleaned);
    if (!parsed.ok)
      throw new UnprocessableError(
        'invalid_unit',
        'The unit does not fit the unit template',
        parsed.problems,
      );
    return toUnitView(await this.#units.create({ unit: parsed.unit, createdBy: playerId }), playerId);
  }
}
