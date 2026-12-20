// Section 20, B6 and B7 of docs/phone-catalog.md: the saved case boards move with the documents, in the same plan and
// transaction. On PGlite with the real migrations, content and map of Noa's old card IDs. The boards are made up, in the
// three shapes the read-only check found in production: one that moves whole with links, one already in the new IDs'
// shape, and one whose four cards are all unknown.
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, test } from 'vitest';
import { clueIdsOf } from '../../scripts/convert-boards-v5.ts';
import {
  applyConversion,
  ConversionStopped,
  planConversion,
  revertConversion,
  type Targets,
  v4Baseline,
} from '../../scripts/convert-units-v5.ts';
import { loadReadyContent } from '../../src/content/ready-content.ts';
import { loadReadyContentV5 } from '../../src/content/ready-content-v5.ts';
import { syncReadyContent } from '../../src/repositories/postgres/sync-ready-content.ts';
import { emptyTables, migratedDatabase, pgliteDb, pgliteTransactionalDb } from '../fixtures/pglite.ts';

const pg = await migratedDatabase();
const db = pgliteDb(pg);
const tx = pgliteTransactionalDb(pg);
const v4 = await loadReadyContent(undefined, undefined, { hideDevUnits: true });
const v5 = await loadReadyContentV5();
const idMap = JSON.parse(
  readFileSync(
    new URL('../../../frontend/src/content/stranger-v5/saved-board-ids.json', import.meta.url),
    'utf8',
  ),
) as Record<string, string>;
const targets: Targets = {
  units: v5.units,
  translations: v5.translations,
  idMaps: { stranger: idMap },
  baseline: v4Baseline(v4),
};
const HOST = 'db.test';

const stranger = v5.units.find(({ id }) => id === 'stranger');
if (!stranger) throw new Error('no stranger');
const clues = clueIdsOf(stranger);
/* Old IDs that map to five different clues */
const oldIds = Object.entries(idMap)
  .filter(([, to]) => clues.has(to))
  .filter(([, to], index, all) => all.findIndex(([, other]) => other === to) === index)
  .map(([from]) => from)
  .slice(0, 5);
const [o1, o2, o3, o4, o5] = oldIds as [string, string, string, string, string];

const WHOLE = '00000000-0000-4000-8000-00000000000a';
const ALREADY = '00000000-0000-4000-8000-00000000000b';
const LOST = '00000000-0000-4000-8000-00000000000c';
const boards = {
  [WHOLE]: {
    version: 1,
    cards: [o1, o2, o3, o4, o5],
    links: [
      { a: o1, b: o2 },
      { a: o3, b: o4 },
    ],
  },
  [ALREADY]: { version: 1, cards: [...clues].slice(0, 4), links: [] },
  [LOST]: { version: 1, cards: ['old/1', 'old/2', 'old/3', 'old/4'], links: [] },
};

async function seedBoards(which: Record<string, unknown> = boards) {
  for (const [player, value] of Object.entries(which)) {
    await db.query('insert into players (id) values ($1) on conflict do nothing', [player]);
    await db.query(
      `insert into stage_state (player_id, unit_id, key, value) values ($1, 'stranger', 'case', $2::text::jsonb)`,
      [player, JSON.stringify(value)],
    );
  }
}
const boardOf = async (player: string) =>
  (
    await db.query<{ value: { cards: string[]; links: { a: string; b: string }[] } }>(
      `select value from stage_state where player_id = $1 and unit_id = 'stranger' and key = 'case'`,
      [player],
    )
  )[0]?.value;
const state = () =>
  db.query(
    `select player_id, unit_id, key, value::text as value,
            to_char(updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as updated_at
     from stage_state order by player_id, unit_id, key`,
  );
const translations = () =>
  db.query(
    `select unit_id, lang, template_version, md5(content::text) as f from unit_translations order by 1, 2`,
  );

beforeEach(async () => {
  await emptyTables(pg);
  await syncReadyContent(db, v4);
});

test('the made-up boards are the shapes they stand for', () => {
  expect(oldIds).toHaveLength(5);
  expect(oldIds.every((id) => !clues.has(id))).toBe(true);
});

describe('B7: a board that would lose cards', () => {
  test('stops the plan, says which board and what it would lose, and the apply refuses it', async () => {
    await seedBoards();
    const before = await state();
    const { plan } = await planConversion(db, targets, HOST);
    expect(plan.problems).toEqual([
      `The board stranger/${LOST} would lose 4 of its cards and 0 links: record "keep" or "reset" for it`,
    ]);
    await expect(applyConversion(tx, plan, targets)).rejects.toThrow('The plan has problems');
    expect(await state()).toEqual(before);
  });

  test('a board that cannot be read stops it too', async () => {
    await seedBoards({ [LOST]: { cards: 'not a board' } });
    const { plan } = await planConversion(db, targets, HOST);
    expect(plan.problems).toEqual([
      `The board stranger/${LOST} cannot be read: record "keep" or "reset" for it`,
    ]);
  });

  test('"keep": that board stays exactly as it was, and everything else is converted', async () => {
    await seedBoards();
    const kept = (await state()).find((row) => (row as { player_id: string }).player_id === LOST);
    const { plan } = await planConversion(db, targets, HOST, { [`stranger/${LOST}`]: 'keep' });
    expect(plan.problems).toEqual([]);
    expect(await applyConversion(tx, plan, targets)).toMatchObject({ boards: { converted: 1, reset: 0 } });
    expect((await state()).find((row) => (row as { player_id: string }).player_id === LOST)).toEqual(kept);
  });

  test('"reset": that one board is deleted, so the student starts it again; nothing else of theirs is', async () => {
    await seedBoards();
    await db.query(
      `insert into stage_state (player_id, unit_id, key, value) values ($1, 'stranger', 'worlds', '{"w":1}'::jsonb)`,
      [LOST],
    );
    const { plan } = await planConversion(db, targets, HOST, { [`stranger/${LOST}`]: 'reset' });
    expect(await applyConversion(tx, plan, targets)).toMatchObject({ boards: { converted: 1, reset: 1 } });
    expect(await boardOf(LOST)).toBeUndefined();
    const left = await db.query(`select key from stage_state where player_id = $1`, [LOST]);
    expect(left).toEqual([{ key: 'worlds' }]);
  });

  test('a decision for a board that does not exist, or an unknown decision, stops the plan', async () => {
    await seedBoards({ [WHOLE]: boards[WHOLE] });
    const { plan } = await planConversion(db, targets, HOST, {
      [`stranger/${LOST}`]: 'reset',
      [`stranger/${WHOLE}`]: 'maybe' as 'keep',
    });
    expect(plan.problems.join('\n')).toMatch(
      `A decision is recorded for stranger/${LOST}, which has no saved board`,
    );
    expect(plan.problems.join('\n')).toMatch(`The decision for stranger/${WHOLE} is "maybe"`);
  });

  test("a board in another unit is checked against that unit's clues, and stops the plan if it would lose cards", async () => {
    await db.query('insert into players (id) values ($1)', [WHOLE]);
    await db.query(
      `insert into stage_state (player_id, unit_id, key, value) values ($1, 'bully', 'case', $2::text::jsonb)`,
      [WHOLE, JSON.stringify({ version: 1, cards: ['msgs/x/1/1'], links: [] })],
    );
    const { plan } = await planConversion(db, targets, HOST);
    expect(plan.problems).toEqual([
      `The board bully/${WHOLE} would lose 1 of its cards and 0 links: record "keep" or "reset" for it`,
    ]);
  });
});

describe('B6: boards move with the documents', () => {
  const decided = { [`stranger/${LOST}`]: 'keep' } as const;

  test('a board moves whole to the new IDs, links included, and only clues of the v5 case are on it', async () => {
    await seedBoards();
    const { plan } = await planConversion(db, targets, HOST, decided);
    expect(plan.boards.map(({ playerId, action }) => [playerId, action])).toEqual([
      [WHOLE, 'convert'],
      [ALREADY, 'done'],
      [LOST, 'keep'],
    ]);
    await applyConversion(tx, plan, targets);
    const moved = await boardOf(WHOLE);
    expect(moved?.cards).toEqual([o1, o2, o3, o4, o5].map((id) => idMap[id]));
    expect(moved?.links).toEqual([
      { a: idMap[o1], b: idMap[o2] },
      { a: idMap[o3], b: idMap[o4] },
    ]);
    /* The same clue IDs in Hebrew and Arabic, so the board opens in both */
    for (const unit of [stranger, ...v5.translations.filter(({ id }) => id === 'stranger')])
      expect(moved?.cards.every((id) => clueIdsOf(unit).has(id))).toBe(true);
    expect(await boardOf(ALREADY)).toEqual(boards[ALREADY]);
  });

  test('a board that changed since the plan stops it all: no document and no board is written', async () => {
    await seedBoards();
    const { plan } = await planConversion(db, targets, HOST, decided);
    await db.query(
      `update stage_state set value = jsonb_set(value, '{links}', '[]') where player_id = $1 and key = 'case'`,
      [WHOLE],
    );
    const [beforeState, beforeDocs] = [await state(), await translations()];
    await expect(applyConversion(tx, plan, targets)).rejects.toThrow(ConversionStopped);
    expect(await state()).toEqual(beforeState);
    expect(await translations()).toEqual(beforeDocs);
  });

  test('a second run changes nothing', async () => {
    await seedBoards();
    const { plan } = await planConversion(db, targets, HOST, decided);
    await applyConversion(tx, plan, targets);
    const after = await state();
    const { plan: again } = await planConversion(db, targets, HOST, decided);
    expect(again.problems).toEqual([]);
    expect(again.boards.map(({ action }) => action)).toEqual(['done', 'done', 'keep']);
    expect(await applyConversion(tx, again, targets)).toEqual({
      written: 0,
      boards: { converted: 0, reset: 0 },
    });
    expect(await state()).toEqual(after);
  });

  test('an old-format board saved after the conversion (a stale tab) stops the next plan', async () => {
    await seedBoards({ [ALREADY]: boards[ALREADY] });
    const { plan } = await planConversion(db, targets, HOST);
    await applyConversion(tx, plan, targets);
    await seedBoards({ [WHOLE]: boards[WHOLE] });
    const { plan: next } = await planConversion(db, targets, HOST);
    expect(next.problems.join('\n')).toMatch(
      'The documents are already converted, but 1 saved boards are not',
    );
    await expect(applyConversion(tx, next, targets)).rejects.toThrow(ConversionStopped);
  });

  test('revert puts every board back exactly, timestamps included: the converted one and the reset one', async () => {
    await seedBoards();
    const before = await state();
    const { plan, before: images } = await planConversion(db, targets, HOST, {
      [`stranger/${LOST}`]: 'reset',
    });
    await applyConversion(tx, plan, targets);
    expect(await revertConversion(tx, images, targets)).toMatchObject({ boards: 2 });
    expect(await state()).toEqual(before);
  });

  test('revert refuses when a board changed after the conversion, and restores nothing', async () => {
    await seedBoards();
    const { plan, before: images } = await planConversion(db, targets, HOST, decided);
    await applyConversion(tx, plan, targets);
    await db.query(
      `update stage_state set value = jsonb_set(value, '{links}', '[]') where player_id = $1 and key = 'case'`,
      [WHOLE],
    );
    const after = await state();
    await expect(revertConversion(tx, images, targets)).rejects.toThrow(
      'is no longer what the conversion left',
    );
    expect(await state()).toEqual(after);
  });
});

describe('a save of the same content is still a change: boards are compared by revision too', () => {
  const decided = { [`stranger/${LOST}`]: 'keep' } as const;
  /* What the app's save does (postgres-stage-state.repository.ts): the value, and updated_at = now(). PGlite's clock ticks
     in milliseconds, not microseconds as Postgres's does, so it waits for the next one first: a save is always later */
  const saveAgain = async (player: string) => {
    await tick();
    await db.query(
      `update stage_state set value = value, updated_at = now() where player_id = $1 and key = 'case'`,
      [player],
    );
  };
  const tick = () => new Promise((resolve) => setTimeout(resolve, 3));
  test.each([WHOLE, ALREADY, LOST])(
    'a board saved again after the plan, unchanged, stops the apply: nothing is written (%s)',
    async (player) => {
      await seedBoards();
      const { plan } = await planConversion(db, targets, HOST, decided);
      await saveAgain(player);
      const [beforeState, beforeDocs] = [await state(), await translations()];
      await expect(applyConversion(tx, plan, targets)).rejects.toThrow('changed since the plan was made');
      expect(await state()).toEqual(beforeState);
      expect(await translations()).toEqual(beforeDocs);
    },
  );

  test('a board changed and changed back after the plan stops the apply', async () => {
    await seedBoards();
    const { plan } = await planConversion(db, targets, HOST, decided);
    await db.query(
      `update stage_state set value = '{"version":1,"cards":[],"links":[]}' where player_id = $1`,
      [WHOLE],
    );
    await tick();
    await db.query(
      `update stage_state set value = $2::text::jsonb, updated_at = now() where player_id = $1`,
      [WHOLE, JSON.stringify(boards[WHOLE])],
    );
    await expect(applyConversion(tx, plan, targets)).rejects.toThrow('changed since the plan was made');
  });

  test('a converted board saved again after the conversion, unchanged, stops the revert: nothing is restored', async () => {
    await seedBoards();
    const { plan, before: images } = await planConversion(db, targets, HOST, decided);
    await applyConversion(tx, plan, targets);
    await saveAgain(WHOLE);
    const [after, afterDocs] = [await state(), await translations()];
    await expect(revertConversion(tx, images, targets)).rejects.toThrow(
      'is no longer what the conversion left',
    );
    expect(await state()).toEqual(after);
    expect(await translations()).toEqual(afterDocs);
  });

  test('a translation saved again after the conversion, unchanged, stops the revert too', async () => {
    await seedBoards();
    const { plan, before: images } = await planConversion(db, targets, HOST, decided);
    await applyConversion(tx, plan, targets);
    await tick();
    await db.query(
      `update unit_translations set updated_at = now() where unit_id = 'stranger' and lang = 'ar'`,
    );
    const after = await state();
    await expect(revertConversion(tx, images, targets)).rejects.toThrow(
      'no longer holds the document the conversion wrote',
    );
    expect(await state()).toEqual(after);
  });

  test('the conversion writes its documents and boards with one timestamp, so the revert can recognise them', async () => {
    await seedBoards();
    const { plan } = await planConversion(db, targets, HOST, decided);
    await applyConversion(tx, plan, targets);
    const stamps = await db.query<{ at: string }>(
      `select distinct updated_at::text as at from (
         select updated_at from unit_translations
         union all select updated_at from stage_state where player_id = $1) written`,
      [WHOLE],
    );
    expect(stamps).toHaveLength(1);
  });
});
