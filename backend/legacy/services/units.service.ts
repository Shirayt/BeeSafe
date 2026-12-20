import {
  DEFAULT_LANG,
  isRecord,
  checkDraftV5,
  type ValidateUnitResponse,
  type UnitAssignmentSummary,
  type BeeKingdom,
  type Swarm,
  type TimeMachine,
  type PhoneCase,
} from '@beesafe/shared';
import {
  parseUnit,
  upgrade,
  withoutUnknownFields,
  type UnitRecord,
  type UnitView,
} from '@beesafe/shared/legacy';
import type {
  SwarmRecord,
  TimeMachineRecord,
  BeeKingdomRecord,
  PhoneCaseRecord,
} from '../content/ready-content.ts';
import { NotFoundError, UnprocessableError } from '../../src/errors/app-error.ts';
import type { FeedRepository } from '../../src/repositories/feed.repository.ts';
import type { LegacyRepositories, UnitsRepository } from '../repositories/units.repository.ts';
import type { UnitViewer } from '../../src/services/unit-access.ts';

/* Fields of the template that the site fills, never the one who writes the unit: they are dropped from a new unit */
const SITE_FIELDS = ['id', 'mine', 'demo', 'rich', 'n'] as const;

export const toUnitView = ({ unit, createdBy }: UnitRecord, playerId: string): UnitView => ({
  unit,
  mine: createdBy === playerId,
});

export type { UnitViewer };

export class UnitsService {
  readonly #units: UnitsRepository;
  readonly #feed: FeedRepository;

  readonly #assignments: LegacyRepositories['assignments'];
  /** The phone case of a unit in a language, by `${unit ID}/${language}` */
  readonly #phoneCases = new Map<string, PhoneCase>();
  /** The Bee Kingdom of a unit in a language, by `${unit ID}/${language}` */
  readonly #beeKingdoms = new Map<string, BeeKingdom>();
  readonly #timeMachines = new Map<string, TimeMachine>();
  /** The Swarm of a unit in a language, by `${unit ID}/${language}` */
  readonly #swarms = new Map<string, Swarm>();

  constructor(
    { units, feed, assignments }: Pick<LegacyRepositories, 'units' | 'feed' | 'assignments'>,
    {
      phoneCases = [],
      beeKingdoms = [],
      timeMachines = [],
      swarms = [],
    }: {
      phoneCases?: readonly PhoneCaseRecord[];
      beeKingdoms?: readonly BeeKingdomRecord[];
      timeMachines?: readonly TimeMachineRecord[];
      swarms?: readonly SwarmRecord[];
    } = {},
  ) {
    this.#units = units;
    this.#feed = feed;
    this.#assignments = assignments;
    for (const { unitId, lang, phoneCase } of phoneCases)
      this.#phoneCases.set(`${unitId}/${lang}`, phoneCase);
    for (const { unitId, lang, beeKingdom } of beeKingdoms)
      this.#beeKingdoms.set(`${unitId}/${lang}`, beeKingdom);
    for (const { unitId, lang, timeMachine } of timeMachines)
      this.#timeMachines.set(`${unitId}/${lang}`, timeMachine);
    for (const { unitId, lang, swarm } of swarms) this.#swarms.set(`${unitId}/${lang}`, swarm);
  }

  /**
   * The view with the unit's phone case and Bee Kingdom in the language the unit comes in, for a unit that has them. Only
   * a single unit carries them, as the stage page asks for it: the lists of the map do not need a story each
   */
  /** Checks a version 5 draft. Reads nothing and saves nothing */
  validateDraft(draft: unknown): ValidateUnitResponse {
    return checkDraftV5(draft);
  }

  #withCase(view: UnitView): UnitView {
    const { id, lang } = view.unit;
    const phoneCase = this.#phoneCases.get(`${id}/${lang}`);
    const beeKingdom = this.#beeKingdoms.get(`${id}/${lang}`);
    const timeMachine = this.#timeMachines.get(`${id}/${lang}`);
    const swarm = this.#swarms.get(`${id}/${lang}`);

    return {
      ...view,
      ...(phoneCase && { phoneCase }),
      ...(beeKingdom && { beeKingdom }),
      ...(timeMachine && { timeMachine }),
      ...(swarm && { swarm }),
    };
  }

  /**
   * Students see currently assigned units. For teachers, the repository localizes ready-made units while
   * preserving every owned unit in its authored language.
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
    return visible.map((record) => toUnitView(record, playerId));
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
      return this.#withCase({
        ...toUnitView(await this.require(unitId, lang), viewer.playerId),
        assignment,
      });
    }
    const record = await this.require(unitId, lang);
    if (!record.createdBy || record.createdBy === viewer.playerId || (await this.#feed.hasSharedUnit(unitId)))
      return this.#withCase(toUnitView(record, viewer.playerId));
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
