import {
  DEFAULT_LANG,
  isRecord,
  parseUnit,
  upgrade,
  withoutUnknownFields,
  type UnitRecord,
  type UnitView,
} from '@beesafe/shared';
import { NotFoundError, UnprocessableError } from '../errors/app-error.ts';
import type { FeedRepository } from '../repositories/feed.repository.ts';
import type { UnitsRepository } from '../repositories/units.repository.ts';

/* Fields of the template that the site fills, never the one who writes the unit: they are dropped from a new unit */
const SITE_FIELDS = ['id', 'mine', 'demo', 'rich', 'n'] as const;

export const toUnitView = ({ unit, createdBy }: UnitRecord, playerId: string): UnitView => ({
  unit,
  mine: createdBy === playerId,
});

export class UnitsService {
  readonly #units: UnitsRepository;
  readonly #feed: FeedRepository;

  constructor({ units, feed }: { units: UnitsRepository; feed: FeedRepository }) {
    this.#units = units;
    this.#feed = feed;
  }

  /**
   * The units the map shows the player: the ready-made ones and the ones the player made, in `lang`. When none is
   * in `lang`, the ones in the default language
   */
  async list(playerId: string, lang: string = DEFAULT_LANG): Promise<UnitView[]> {
    const visible = await this.#units.listForPlayer(playerId);
    const inLang = (wanted: string) => visible.filter(({ unit }) => unit.lang === wanted);
    const own = inLang(lang);
    return (own.length ? own : inLang(DEFAULT_LANG)).map((record) => toUnitView(record, playerId));
  }

  /** Any unit by its ID, also one another player made: a post in the feed can share it */
  async get(playerId: string, unitId: string): Promise<UnitView> {
    return toUnitView(await this.requireVisible(playerId, unitId), playerId);
  }

  async requireVisible(playerId: string, unitId: string): Promise<UnitRecord> {
    const record = await this.require(unitId);
    if (!record.createdBy || record.createdBy === playerId) return record;
    if (await this.#feed.hasSharedUnit(unitId)) return record;
    throw new NotFoundError('unit_not_found', 'Unit not found');
  }

  /** The unit, or NotFoundError. For the services that work in a unit */
  async require(unitId: string): Promise<UnitRecord> {
    const record = await this.#units.findById(unitId);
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
