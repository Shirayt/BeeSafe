import type { StageScore } from '@beesafe/shared';
import type { ScoreId, ScoresRepository } from '../scores.repository.ts';
import { iso, isUuid, json, type Db } from './db.ts';

const SCORE = `
  player_id::text  as "playerId",
  unit_id          as "unitId",
  stage::int       as "stage",
  best_xp          as "bestXp",
  ${iso('updated_at')} as "updatedAt"`;

export class PostgresScoresRepository implements ScoresRepository {
  readonly #db: Db;

  constructor(db: Db) {
    this.#db = db;
  }

  listByPlayer(playerId: string): Promise<StageScore[]> {
    return this.#db.query<StageScore>(`select ${SCORE} from stage_scores where player_id = $1`, [playerId]);
  }

  listByPlayers(playerIds: readonly string[]): Promise<StageScore[]> {
    /* One parameter, the IDs as JSON, so any number of players is one query. An ID that is not a UUID is no player */
    return this.#db.query<StageScore>(
      `select ${SCORE} from stage_scores
       where player_id in (select value::uuid from jsonb_array_elements_text($1::text::jsonb))`,
      [json(playerIds.filter(isUuid))],
    );
  }

  async find({ playerId, unitId, stage }: ScoreId): Promise<StageScore | null> {
    const [row] = await this.#db.query<StageScore>(
      `select ${SCORE} from stage_scores where player_id = $1 and unit_id = $2 and stage = $3`,
      [playerId, unitId, stage],
    );
    return row ?? null;
  }

  async saveBest({ playerId, unitId, stage, bestXp }: ScoreId & { bestXp: number }): Promise<StageScore> {
    /* One statement: the row is written only when there is none, or the one there has less XP. Postgres locks
       the row for the check, so two saves at the same time keep the higher */
    const [saved] = await this.#db.query<StageScore>(
      `insert into stage_scores (player_id, unit_id, stage, best_xp) values ($1, $2, $3, $4)
       on conflict (player_id, unit_id, stage) do update
         set best_xp = excluded.best_xp, updated_at = now()
         where stage_scores.best_xp < excluded.best_xp
       returning ${SCORE}`,
      [playerId, unitId, stage, bestXp],
    );
    if (saved) return saved;
    const kept = await this.find({ playerId, unitId, stage });
    if (!kept)
      throw new Error(`The score of "${playerId}" in "${unitId}", stage ${String(stage)}, is missing`);
    return kept;
  }

  async deleteByUnit(playerId: string, unitId: string): Promise<number> {
    const rows = await this.#db.query(
      `delete from stage_scores where player_id = $1 and unit_id = $2 returning 1`,
      [playerId, unitId],
    );
    return rows.length;
  }
}
