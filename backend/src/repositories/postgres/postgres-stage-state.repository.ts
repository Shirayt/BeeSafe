import type { JsonValue, StageState } from '@beesafe/shared';
import type { StageStateId, StageStateRepository } from '../stage-state.repository.ts';
import { iso, isUuid, json, type Db } from './db.ts';

const STATE = `
  player_id::text  as "playerId",
  unit_id          as "unitId",
  key              as "key",
  value            as "value",
  ${iso('updated_at')} as "updatedAt"`;

export class PostgresStageStateRepository implements StageStateRepository {
  readonly #db: Db;

  constructor(db: Db) {
    this.#db = db;
  }

  listByPlayers(playerIds: readonly string[]): Promise<StageState[]> {
    /* One parameter, the IDs as JSON, so any number of players is one query. An ID that is not a UUID is no player */
    return this.#db.query<StageState>(
      `select ${STATE} from stage_state
       where player_id in (select value::uuid from jsonb_array_elements_text($1::text::jsonb))`,
      [json(playerIds.filter(isUuid))],
    );
  }

  async find({ playerId, unitId, key }: StageStateId): Promise<StageState | null> {
    const [row] = await this.#db.query<StageState>(
      `select ${STATE} from stage_state where player_id = $1 and unit_id = $2 and key = $3`,
      [playerId, unitId, key],
    );
    return row ?? null;
  }

  async save({ playerId, unitId, key, value }: StageStateId & { value: JsonValue }): Promise<StageState> {
    const [row] = await this.#db.query<StageState>(
      `insert into stage_state (player_id, unit_id, key, value) values ($1, $2, $3, $4::text::jsonb)
       on conflict (player_id, unit_id, key) do update set value = excluded.value, updated_at = now()
       returning ${STATE}`,
      [playerId, unitId, key, json(value)],
    );
    if (!row) throw new Error(`The state "${key}" of "${playerId}" in "${unitId}" was not saved`);
    return row;
  }

  async deleteByUnit(playerId: string, unitId: string): Promise<number> {
    const rows = await this.#db.query(
      `delete from stage_state where player_id = $1 and unit_id = $2 returning 1`,
      [playerId, unitId],
    );
    return rows.length;
  }
}
