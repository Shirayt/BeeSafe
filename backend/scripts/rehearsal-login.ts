/**
 * LOCAL ONLY: the rehearsal of the switch to version 5 (docs/phone-catalog.md, section 20, B9), on Postgres in memory
 * (PGlite), with no install, no Docker and no live database. In order:
 * 1. every migration of supabase/migrations/, as the tests run them;
 * 2. the ready-made units in version 4, as production holds them today;
 * 3. saved stranger boards in the old card IDs: one student's (login 000000098, password beesafe-local), which moves whole with its links, and another
 *    student's whose cards are all unknown, reset by a recorded decision (D2);
 * 4. the real conversion, `planConversion` then `applyConversion`, which stops on any problem;
 * 5. the version 5 server (UNITS_V5) on that database, with the same local accounts as `npm run dev:login`.
 * Run: npm run dev:login:rehearsal --workspace @beesafe/backend [-- --empty-assignments]
 */
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { loadReadyContent } from '../src/content/ready-content.ts';
import { loadReadyContentV5 } from '../src/content/ready-content-v5.ts';
import { syncReadyContent } from '../src/repositories/postgres/sync-ready-content.ts';
import { migratedDatabase, pgliteDb, pgliteTransactionalDb } from '../test/fixtures/pglite.ts';
import { clueIdsOf } from './convert-boards-v5.ts';
import { applyConversion, planConversion, type Targets, v4Baseline } from './convert-units-v5.ts';
import { startLocalLogin } from './local-login.ts';

export const REHEARSAL_STUDENT = '00000000-0000-4000-8000-0000000000b9';
/** The login ID of the student whose board is converted (password: beesafe-local) */
export const REHEARSAL_LOGIN_ID = '000000098';
export const RESET_STUDENT = '00000000-0000-4000-8000-0000000000c9';

const idMap = JSON.parse(
  readFileSync(
    new URL('../../frontend/src/content/stranger-v5/saved-board-ids.json', import.meta.url),
    'utf8',
  ),
) as Record<string, string>;

/* A board in the middle of the game, in the old card IDs: five cards collected, and two of the case's true connections
   found (gift and guilt, profile and the school message). After the conversion the game shows one card being worked on
   and two links */
const OLD = {
  gift: 'pixo/notifications/1',
  guilt: 'msgs/dani/3/2',
  profile: 'pixo/me',
  school: 'msgs/dani/2/1',
  birthday: 'msgs/dani/2/0',
};

/** That board, after checking that each old ID still becomes a clue of the version 5 case */
export function oldBoard(targets: Targets): {
  version: 1;
  cards: string[];
  links: { a: string; b: string }[];
} {
  const stranger = targets.units.find(({ id }) => id === 'stranger');
  if (!stranger) throw new Error('No version 5 stranger unit');
  const clues = clueIdsOf(stranger);
  for (const old of Object.values(OLD)) {
    const to = idMap[old];
    if (!to || !clues.has(to)) throw new Error(`The old card ${old} no longer becomes a clue`);
  }
  return {
    version: 1,
    cards: Object.values(OLD),
    links: [
      { a: OLD.gift, b: OLD.guilt },
      { a: OLD.profile, b: OLD.school },
    ],
  };
}

export async function prepareRehearsal() {
  const pg = await migratedDatabase();
  const db = pgliteDb(pg);
  const v4 = await loadReadyContent(undefined, undefined, { hideDevUnits: true });
  await syncReadyContent(db, v4);
  const v5 = await loadReadyContentV5();
  const targets: Targets = {
    units: v5.units,
    translations: v5.translations,
    idMaps: { stranger: idMap },
    baseline: v4Baseline(v4),
  };
  const saved = {
    [REHEARSAL_STUDENT]: oldBoard(targets),
    [RESET_STUDENT]: { version: 1, cards: ['old/1', 'old/2', 'old/3', 'old/4'], links: [] },
  };
  for (const [player, value] of Object.entries(saved)) {
    await db.query('insert into players (id) values ($1)', [player]);
    await db.query(
      `insert into stage_state (player_id, unit_id, key, value) values ($1, 'stranger', 'case', $2::text::jsonb)`,
      [player, JSON.stringify(value)],
    );
  }
  const { plan } = await planConversion(db, targets, 'rehearsal', { [`stranger/${RESET_STUDENT}`]: 'reset' });
  if (plan.problems.length) throw new Error(`The rehearsal plan has problems:\n${plan.problems.join('\n')}`);
  const result = await applyConversion(pgliteTransactionalDb(pg), plan, targets);
  return { db, saved, result, idMap };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { db, result } = await prepareRehearsal();
  console.log(
    `Rehearsal: converted ${String(result.written)} translations and ${String(result.boards.converted)} saved boards, reset ${String(result.boards.reset)}`,
  );
  await startLocalLogin(process.env, {
    emptyAssignments: process.argv.includes('--empty-assignments'),
    rehearsal: { db, boardStudent: { playerId: REHEARSAL_STUDENT, idNumber: REHEARSAL_LOGIN_ID } },
  });
}
