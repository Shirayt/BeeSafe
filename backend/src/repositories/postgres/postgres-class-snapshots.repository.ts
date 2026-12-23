import type { ClassSnapshotsRepository, ClassWeeklySnapshot } from '../class-snapshots.repository.ts';
import { isUuid, json, type Db } from './db.ts';

export class PostgresClassSnapshotsRepository implements ClassSnapshotsRepository {
  readonly #db: Db;

  constructor(db: Db) {
    this.#db = db;
  }

  async insertIfMissing({
    classId,
    weekStart,
    rulesVersion,
    metrics,
  }: ClassWeeklySnapshot): Promise<boolean> {
    /* The day is sent and read as text, so no client turns it into a time in some time zone */
    const rows = await this.#db.query(
      `insert into class_weekly_snapshots (class_id, week_start, rules_version, metrics)
       values ($1, $2::text::date, $3, $4::text::jsonb)
       on conflict (class_id, week_start) do nothing
       returning 1`,
      [classId, weekStart, rulesVersion, json(metrics)],
    );
    return rows.length > 0;
  }

  async listByClass(classId: string): Promise<ClassWeeklySnapshot[]> {
    if (!isUuid(classId)) return [];
    return this.#db.query<ClassWeeklySnapshot>(
      `select class_id::text as "classId", to_char(week_start, 'YYYY-MM-DD') as "weekStart",
         rules_version as "rulesVersion", metrics as "metrics"
       from class_weekly_snapshots where class_id = $1 order by week_start`,
      [classId],
    );
  }
}
