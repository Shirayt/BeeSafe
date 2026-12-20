// The rehearsal of the switch (docs/phone-catalog.md, section 20, B9): it builds its own Postgres, converts it with the
// real tool, and never takes a database from the environment.
import { expect, test } from 'vitest';
import { rehearsalConfig } from '../../scripts/local-login.ts';
import { prepareRehearsal, REHEARSAL_STUDENT, RESET_STUDENT } from '../../scripts/rehearsal-login.ts';

test('the units become version 5, the demo board moves whole to the new IDs, and the lost one is reset as decided', async () => {
  const { db, saved, result, idMap } = await prepareRehearsal();
  expect(result).toEqual({ written: 8, boards: { converted: 1, reset: 1 } });
  expect(await db.query(`select distinct template_version from unit_translations`)).toEqual([
    { template_version: 5 },
  ]);
  const boards = await db.query<{ player_id: string; value: { cards: string[]; links: unknown[] } }>(
    `select player_id::text, value from stage_state where key = 'case' order by player_id`,
  );
  const old = saved[REHEARSAL_STUDENT];
  expect(boards).toEqual([
    {
      player_id: REHEARSAL_STUDENT,
      value: {
        ...old,
        cards: old.cards.map((id) => idMap[id]),
        links: old.links.map(({ a, b }) => ({ a: idMap[a], b: idMap[b] })),
      },
    },
  ]);
  expect(boards.some(({ player_id }) => player_id === RESET_STUDENT)).toBe(false);
}, 30_000);

test('it refuses a database from the environment, and production', () => {
  expect(() => rehearsalConfig({ DATABASE_URL: 'postgres://live.example/db' })).toThrow(
    'makes its own database',
  );
  expect(() => rehearsalConfig({ DATA_STORE: 'supabase' })).toThrow('makes its own database');
  expect(() => rehearsalConfig({ NODE_ENV: 'production' })).toThrow('makes its own database');
  expect(rehearsalConfig({})).toMatchObject({ UNITS_V5: true, DATA_STORE: 'supabase' });
});
