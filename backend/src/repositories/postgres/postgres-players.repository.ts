import type { Player, PlayerChanges } from '@beesafe/shared';
import type { PlayersRepository } from '../players.repository.ts';
import { iso, isUuid, json, type Db } from './db.ts';

/* A row of players as a Player: every column named as the type names it */
const PLAYER = `
  id::text            as "id",
  current_unit_id     as "currentUnitId",
  streak              as "streak",
  last_visit::text    as "lastVisit",
  bee_look            as "beeLook",
  bee_chosen          as "beeChosen",
  bee_name            as "beeName",
  welcome_step        as "welcomeStep",
  all_bee_items_open  as "allBeeItemsOpen",
  all_stages_open     as "allStagesOpen",
  closet_seen         as "closetSeen",
  ${iso('created_at')} as "createdAt"`;

/* The fields of PlayerChanges that are a column each; beeLook is changed by slot, below */
const COLUMNS = {
  currentUnitId: 'current_unit_id',
  streak: 'streak',
  lastVisit: 'last_visit',
  beeChosen: 'bee_chosen',
  beeName: 'bee_name',
  welcomeStep: 'welcome_step',
  allBeeItemsOpen: 'all_bee_items_open',
  allStagesOpen: 'all_stages_open',
  closetSeen: 'closet_seen',
} as const satisfies Record<Exclude<keyof PlayerChanges, 'beeLook'>, string>;

export class PostgresPlayersRepository implements PlayersRepository {
  readonly #db: Db;

  constructor(db: Db) {
    this.#db = db;
  }

  async findById(id: string): Promise<Player | null> {
    if (!isUuid(id)) return null;
    const [row] = await this.#db.query<Player>(`select ${PLAYER} from players where id = $1`, [id]);
    return row ?? null;
  }

  async findOrCreate(id: string): Promise<Player> {
    /* Two at once: one inserts, the other's insert does nothing, and both read the same row */
    await this.#db.query(`insert into players (id) values ($1) on conflict (id) do nothing`, [id]);
    const player = await this.findById(id);
    if (!player) throw new Error(`The player "${id}" was not created`);
    return player;
  }

  async update(id: string, changes: PlayerChanges): Promise<Player | null> {
    if (!isUuid(id)) return null;
    const params: unknown[] = [id];
    const sets: string[] = [];
    for (const [field, column] of Object.entries(COLUMNS)) {
      const value = changes[field as keyof typeof COLUMNS];
      if (value === undefined) continue;
      params.push(value);
      sets.push(`${column} = $${String(params.length)}`);
    }
    if (changes.beeLook !== undefined) {
      /* One step: the slots given are written over the saved ones, then the slots given as null are removed */
      params.push(json(changes.beeLook));
      sets.push(`bee_look = jsonb_strip_nulls(bee_look || $${String(params.length)}::text::jsonb)`);
    }
    if (sets.length === 0) return this.findById(id);
    const [row] = await this.#db.query<Player>(
      `update players set ${sets.join(', ')} where id = $1 returning ${PLAYER}`,
      params,
    );
    return row ?? null;
  }
}
