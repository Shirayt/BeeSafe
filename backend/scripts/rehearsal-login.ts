/** Isolated PostgreSQL rehearsal with the current catalog and a saved investigation board. */
import { pathToFileURL } from 'node:url';
import { createContainer } from '../src/container.ts';
import { createLogger } from '../src/logger.ts';
import { migratedDatabase, pgliteDb } from '../test/fixtures/pglite.ts';
import { seedContent } from '../test/fixtures/seed-content.ts';
import { startLocalLogin } from './local-login.ts';

export const REHEARSAL_STUDENT = '00000000-0000-4000-8000-0000000000b9';
const REHEARSAL_LOGIN_ID = '000000098';

export const SAVED_BOARD = {
  version: 1,
  cards: ['gift', 'guilt', 'profile', 'school-msg', 'birthday-msg'],
  links: [
    { a: 'gift', b: 'guilt' },
    { a: 'profile', b: 'school-msg' },
  ],
};

export async function prepareRehearsal() {
  const pg = await migratedDatabase();
  const db = pgliteDb(pg);
  try {
    await seedContent(db);
    await db.query('insert into players (id) values ($1)', [REHEARSAL_STUDENT]);
    await db.query(
      "insert into stage_state (player_id, unit_id, key, value) values ($1, 'stranger', 'case', $2::text::jsonb)",
      [REHEARSAL_STUDENT, JSON.stringify(SAVED_BOARD)],
    );
    await db.query(
      "insert into stage_scores (player_id, unit_id, stage, best_xp) values ($1, 'stranger', 2, 35)",
      [REHEARSAL_STUDENT],
    );
    return { db, close: () => pg.close() };
  } catch (error) {
    await pg.close();
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { db } = await prepareRehearsal();
  await createContainer({ NODE_ENV: 'test' }, createLogger({ LOG_LEVEL: 'warn', NODE_ENV: 'test' }), { db });
  await startLocalLogin(process.env, {
    emptyAssignments: process.argv.includes('--empty-assignments'),
    rehearsal: { db, boardStudent: { playerId: REHEARSAL_STUDENT, idNumber: REHEARSAL_LOGIN_ID } },
  });
}
