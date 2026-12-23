import type { TopicCount, TopicSignal, TopicSignalsRepository } from '../topic-signals.repository.ts';
import type { Db } from './db.ts';

/** private.class_topic_signals (supabase/migrations/20261223120000_class_topic_signals.sql) */
export class PostgresTopicSignalsRepository implements TopicSignalsRepository {
  readonly #db: Db;

  constructor(db: Db) {
    this.#db = db;
  }

  async note({ classId, topic, digest, day }: TopicSignal): Promise<void> {
    await this.#db.query(
      `insert into private.class_topic_signals (class_id, topic, student_digest, last_day)
       values ($1, $2, decode($3, 'hex'), $4::date)
       on conflict (class_id, topic, student_digest) do update
         set last_day = greatest(class_topic_signals.last_day, excluded.last_day)`,
      [classId, topic, digest, day],
    );
  }

  countSince(classId: string, since: string): Promise<TopicCount[]> {
    return this.#db.query<TopicCount>(
      `select topic, count(*)::int as students from private.class_topic_signals
       where class_id = $1 and last_day >= $2::date
       group by topic`,
      [classId, since],
    );
  }

  listSince(classId: string, since: string): Promise<Pick<TopicSignal, 'topic' | 'digest'>[]> {
    return this.#db.query<Pick<TopicSignal, 'topic' | 'digest'>>(
      `select topic, encode(student_digest, 'hex') as digest from private.class_topic_signals
       where class_id = $1 and last_day >= $2::date`,
      [classId, since],
    );
  }

  async forgetBefore(day: string): Promise<number> {
    const rows = await this.#db.query(
      `delete from private.class_topic_signals where last_day < $1::date returning 1`,
      [day],
    );
    return rows.length;
  }
}
