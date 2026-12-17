import { ABSOLUTE_MS, IDLE_MS, type SessionsRepository } from '../sessions.repository.ts';
import type { Db } from './db.ts';

function deadlines(now: Date) {
  return [
    new Date(now.getTime() - IDLE_MS).toISOString(),
    new Date(now.getTime() - ABSOLUTE_MS).toISOString(),
  ];
}

export function postgresSessions(db: Db): SessionsRepository {
  return {
    async create(digest, playerId, now) {
      await db.query(
        `with expired as (
   delete from private.app_sessions where last_active_at <= $4 or created_at <= $5
 )
 insert into private.app_sessions(session_digest,player_id,created_at,last_active_at)
 values (decode($1,'hex'),$2,$3,$3)`,
        [digest, playerId, now.toISOString(), ...deadlines(now)],
      );
    },
    async touch(digest, now) {
      const [row] = await db.query<{ player_id: string }>(
        `update private.app_sessions
 set last_active_at = greatest(last_active_at, $2::timestamptz)
 where session_digest = decode($1,'hex') and last_active_at > $3 and created_at > $4
 returning player_id`,
        [digest, now.toISOString(), ...deadlines(now)],
      );
      return row?.player_id ?? null;
    },
    async remove(digest) {
      await db.query("delete from private.app_sessions where session_digest = decode($1,'hex')", [digest]);
    },
  };
}
