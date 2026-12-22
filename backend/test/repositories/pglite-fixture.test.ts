import { expect, test } from 'vitest';
import { migratedDatabase } from '../fixtures/pglite.ts';

test('the fixture calls the hook once after the initial schema and before the later migrations', async () => {
  let calls = 0;
  const pg = await migratedDatabase(async (db) => {
    calls += 1;
    const { rows } = await db.query(
      "select to_regclass('public.players') is not null as players, to_regclass('public.classes') is not null as classes",
    );
    expect(rows).toEqual([{ players: true, classes: false }]);
  });

  try {
    expect(calls).toBe(1);
    const { rows } = await pg.query("select to_regclass('public.classes') is not null as classes");
    expect(rows).toEqual([{ classes: true }]);
  } finally {
    await pg.close();
  }
  /* It builds a whole database inside the test, which takes longer than the default when every suite runs at once */
}, 30_000);

test('the fixture rejects an unknown stop point before opening a database', async () => {
  await expect(migratedDatabase(undefined, { stopBefore: 'missing.sql' })).rejects.toThrow(
    'Unknown PGlite migration stop point: missing.sql',
  );
});
