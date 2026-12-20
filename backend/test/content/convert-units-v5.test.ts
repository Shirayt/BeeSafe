// Section 20 B1 and B5 of docs/phone-catalog.md: the four ready-made units converted from version 4 to the reviewed
// version 5 documents in the database, and read back as version 5. On PGlite with the real migrations and content.
import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import {
  applyConversion,
  ConversionStopped,
  databaseIdentity,
  planConversion,
  requireTarget,
  revertConversion,
  targetName,
  type Targets,
  v4Baseline,
} from '../../scripts/convert-units-v5.ts';
import { loadReadyContent } from '../../src/content/ready-content.ts';
import { loadReadyContentV5 } from '../../src/content/ready-content-v5.ts';
import { loadReadyUnitsV5 } from '../../src/repositories/postgres/postgres-ready-units-v5.ts';
import { syncReadyContent } from '../../src/repositories/postgres/sync-ready-content.ts';
import { emptyTables, migratedDatabase, pgliteDb, pgliteTransactionalDb } from '../fixtures/pglite.ts';

const pg = await migratedDatabase();
const db = pgliteDb(pg);
const tx = pgliteTransactionalDb(pg);
/* What production has today: the version 4 ready-made units, without the units still being built */
const v4 = await loadReadyContent(undefined, undefined, { hideDevUnits: true });
const v5 = await loadReadyContentV5();
/** Which v5 item each old card ID of Noa's story became */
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

const rows = () =>
  db.query<{ unitId: string; lang: string; templateVersion: number }>(
    `select unit_id as "unitId", lang, template_version as "templateVersion" from unit_translations
     where unit_id = any($1::text[]) order by unit_id, lang`,
    [v5.units.map(({ id }) => id)],
  );
const snapshot = () =>
  db.query<{ unitId: string; lang: string; content: unknown; updatedAt: string }>(
    `select unit_id as "unitId", lang, content::text as content,
            to_char(updated_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "updatedAt"
     from unit_translations order by unit_id, lang`,
  );

beforeEach(async () => {
  await emptyTables(pg);
  await syncReadyContent(db, v4);
});

test('the content is what the plan expects: the same four units, each in the same languages, in both versions', () => {
  expect(v5.units.map(({ id }) => id).sort()).toEqual(v4.units.map(({ unit }) => unit.id).sort());
  expect(v5.translations).toHaveLength(v4.unitTranslations.length);
});

describe('plan', () => {
  test('reads only, and lists every translation to convert with a fingerprint and its before-image', async () => {
    const before = await snapshot();
    const { plan, before: images } = await planConversion(db, targets, HOST);
    expect(plan.problems).toEqual([]);
    expect(plan.rows).toHaveLength(v5.units.length + v5.translations.length);
    expect(plan.rows.every((row) => row.action === 'convert' && row.templateVersion === 4)).toBe(true);
    expect(images.rows).toHaveLength(plan.rows.length);
    expect(await snapshot()).toEqual(before);
  });

  test('stops on a translation with no document, a missing one, and a unit that is not ready-made', async () => {
    const [first] = v5.units;
    if (!first) throw new Error('no units');
    await db.query(
      `insert into unit_translations (unit_id, lang, template_version, content, status)
       values ($1, 'en', 4, '{}'::jsonb, 'approved')`,
      [first.id],
    );
    await db.query(`delete from unit_translations where unit_id = $1 and lang = 'ar'`, [first.id]);
    const { plan } = await planConversion(db, targets, HOST);
    expect(plan.problems.join('\n')).toMatch(
      `${first.id}/en is in the database but has no version 5 document`,
    );
    expect(plan.problems.join('\n')).toMatch(
      `${first.id}/ar has a version 5 document but is not in the database`,
    );
  });

  test('stops on a row that is already version 5 with other content', async () => {
    const [first] = v5.units;
    if (!first) throw new Error('no units');
    await db.query(
      `update unit_translations set template_version = 5, content = $2::text::jsonb where unit_id = $1 and lang = $3`,
      [first.id, JSON.stringify({ ...first, title: 'something else' }), first.lang],
    );
    const { plan } = await planConversion(db, targets, HOST);
    expect(plan.problems.join('\n')).toMatch(
      'already version 5, with content other than the reviewed document',
    );
  });
});

describe('apply', () => {
  test('writes every document in place, and the server then reads the four units as version 5', async () => {
    const { plan } = await planConversion(db, targets, HOST);
    expect(await applyConversion(tx, plan, targets)).toEqual({
      written: plan.rows.length,
      boards: { converted: 0, reset: 0 },
    });
    expect((await rows()).every(({ templateVersion }) => templateVersion === 5)).toBe(true);
    const warn = vi.fn();
    const read = await loadReadyUnitsV5(db, warn);
    expect(warn).not.toHaveBeenCalled();
    expect(read.units.map(({ id }) => id)).toEqual(v5.units.map(({ id }) => id));
    expect(read.units).toEqual(v5.units);
    expect(read.translations).toHaveLength(v5.translations.length);
  });

  test('changes nothing else: the unit rows, progress and other tables stay as they were', async () => {
    await db.query(`insert into players (id) values ('00000000-0000-4000-8000-000000000001')`);
    await db.query(
      `insert into stage_state (player_id, unit_id, key, value)
       values ('00000000-0000-4000-8000-000000000001', 'stranger', 'worlds', '{"v":1}'::jsonb)`,
    );
    const others = () =>
      db.query(`select (select json_agg(u order by u.id) from units u) as units,
                       (select json_agg(s) from stage_state s) as state,
                       (select count(*) from feed_posts) as posts`);
    const before = await others();
    const { plan } = await planConversion(db, targets, HOST);
    await applyConversion(tx, plan, targets);
    expect(await others()).toEqual(before);
  });

  test('a second run on the converted rows changes nothing', async () => {
    const { plan } = await planConversion(db, targets, HOST);
    await applyConversion(tx, plan, targets);
    const after = await snapshot();
    expect(await applyConversion(tx, plan, targets)).toEqual({
      written: 0,
      boards: { converted: 0, reset: 0 },
    });
    const { plan: again } = await planConversion(db, targets, HOST);
    expect(again.problems).toEqual([]);
    expect(again.rows.every((row) => row.action === 'done')).toBe(true);
    expect(await snapshot()).toEqual(after);
  });

  test('a row that changed since the plan stops it, and nothing is written', async () => {
    const { plan } = await planConversion(db, targets, HOST);
    await db.query(
      `update unit_translations set content = content || '{"edited": true}'::jsonb where unit_id = 'bully' and lang = 'ar'`,
    );
    const before = await snapshot();
    await expect(applyConversion(tx, plan, targets)).rejects.toThrow(ConversionStopped);
    expect(await snapshot()).toEqual(before);
  });

  test('a failure in the middle rolls every row back', async () => {
    const { plan } = await planConversion(db, targets, HOST);
    const before = await snapshot();
    let writes = 0;
    const failing = {
      transaction: <T>(run: Parameters<typeof tx.transaction<T>>[0]) =>
        tx.transaction((inner) =>
          run({
            query: async (text, params) => {
              if (text.trimStart().startsWith('update') && ++writes === 3) throw new Error('connection lost');
              return inner.query(text, params);
            },
          }),
        ),
    };
    await expect(applyConversion(failing, plan, targets)).rejects.toThrow('connection lost');
    expect(await snapshot()).toEqual(before);
  });

  test('refuses a plan that has problems', async () => {
    const { plan } = await planConversion(db, targets, HOST);
    await expect(applyConversion(tx, { ...plan, problems: ['x'] }, targets)).rejects.toThrow(
      'The plan has problems',
    );
  });
});

describe('revert', () => {
  test('puts the before-images back exactly, with their timestamps, and the server reads no version 5 unit', async () => {
    const before = await snapshot();
    const { plan, before: images } = await planConversion(db, targets, HOST);
    await applyConversion(tx, plan, targets);
    expect(await revertConversion(tx, images, targets)).toEqual({ restored: images.rows.length, boards: 0 });
    expect(await snapshot()).toEqual(before);
    const warn = vi.fn();
    expect((await loadReadyUnitsV5(db, warn)).units).toEqual([]);
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/4 ready-made units are not version 5 yet/));
  });

  test('stops when a row no longer holds the document the conversion wrote, and restores nothing', async () => {
    const { plan, before: images } = await planConversion(db, targets, HOST);
    await applyConversion(tx, plan, targets);
    await db.query(
      `update unit_translations set content = content || '{"edited": true}'::jsonb where unit_id = 'feed' and lang = 'he'`,
    );
    const after = await snapshot();
    await expect(revertConversion(tx, images, targets)).rejects.toThrow('no longer holds the document');
    expect(await snapshot()).toEqual(after);
  });
});

describe('reading ready-made version 5 units', () => {
  const convert = async () => {
    const { plan } = await planConversion(db, targets, HOST);
    await applyConversion(tx, plan, targets);
  };

  test('leaves out a unit with a mix of versions, a broken document and an unfaithful translation, and says why', async () => {
    await convert();
    await db.query(
      `update unit_translations set template_version = 4 where unit_id = 'share' and lang = 'ar'`,
    );
    await db.query(
      `update unit_translations set content = content - 'title' where unit_id = 'bully' and lang = 'he'`,
    );
    await db.query(
      `update unit_translations set content = jsonb_set(content, '{n}', '99') where unit_id = 'feed' and lang = 'ar'`,
    );
    const warn = vi.fn();
    const read = await loadReadyUnitsV5(db, warn);
    expect(read.units.map(({ id }) => id).sort()).toEqual(['feed', 'stranger']);
    expect(read.translations.map(({ id }) => id)).toEqual(['stranger']);
    const said = warn.mock.calls.map(([message]) => String(message)).join('\n');
    expect(said).toMatch('"share" has version 5 and older translations together');
    expect(said).toMatch('"bully" in he does not fit the version 5 template');
    expect(said).toMatch('"feed" in ar is not a faithful translation');
  });

  test('reads no draft unit and no unit that is not ready-made', async () => {
    await convert();
    await db.query(`update units set status = 'draft' where id = 'bully'`);
    await db.query(`update unit_translations set status = 'draft' where unit_id = 'share' and lang = 'ar'`);
    const read = await loadReadyUnitsV5(db, vi.fn());
    expect(read.units.map(({ id }) => id)).not.toContain('bully');
    expect(read.translations.map(({ id, lang }) => `${id}/${lang}`)).not.toContain('share/ar');
  });
});

describe('only the reviewed version 4 documents are converted', () => {
  test('a row already changed when the plan is made stops it, and says which', async () => {
    await db.query(
      `update unit_translations set content = jsonb_set(content, '{title}', '"נערך במסד הנתונים"')
       where unit_id = 'bully' and lang = 'ar'`,
    );
    const { plan } = await planConversion(db, targets, HOST);
    expect(plan.problems).toEqual([
      'The translation bully/ar is not the reviewed version 4 document of backend/content: compare them before converting',
    ]);
    const before = await snapshot();
    await expect(applyConversion(tx, plan, targets)).rejects.toThrow('The plan has problems');
    expect(await snapshot()).toEqual(before);
  });

  test('a row of another version than 4 stops it', async () => {
    await db.query(
      `update unit_translations set template_version = 3 where unit_id = 'share' and lang = 'he'`,
    );
    const { plan } = await planConversion(db, targets, HOST);
    expect(plan.problems).toEqual(['The translation share/he is version 3, not 4']);
  });

  test('a row changed between the plan and the apply stops the apply too', async () => {
    const { plan } = await planConversion(db, targets, HOST);
    await db.query(
      `update unit_translations set content = jsonb_set(content, '{title}', '"אחר כך"')
       where unit_id = 'feed' and lang = 'he'`,
    );
    await expect(applyConversion(tx, plan, targets)).rejects.toThrow(ConversionStopped);
  });
});

describe('the database a plan is for', () => {
  const pooler = (ref: string, password = 'secret') =>
    new URL(`postgresql://postgres.${ref}:${password}@aws-0-eu-central-1.pooler.supabase.com:6543/postgres`);

  test('two projects on the same pooler host are two databases, and the password is never in it', () => {
    expect(databaseIdentity(pooler('liveproject'))).toBe(
      'postgres://postgres.liveproject@aws-0-eu-central-1.pooler.supabase.com:6543/postgres',
    );
    expect(databaseIdentity(pooler('liveproject'))).not.toBe(databaseIdentity(pooler('copyproject')));
    expect(databaseIdentity(pooler('liveproject', 'other'))).toBe(databaseIdentity(pooler('liveproject')));
    expect(databaseIdentity(pooler('liveproject'))).not.toContain('secret');
  });

  test('another port or database on the same host is another database', () => {
    const base = 'postgres://postgres:pw@db.example.com';
    const identities = new Set(
      [`${base}/postgres`, `${base}:5433/postgres`, `${base}/other`].map((url) =>
        databaseIdentity(new URL(url)),
      ),
    );
    expect(identities.size).toBe(3);
    expect(databaseIdentity(new URL(`${base}/postgres`))).toBe(
      databaseIdentity(new URL(`${base}:5432/postgres`)),
    );
  });

  test('--target is the project ref on Supabase, and the host elsewhere', () => {
    expect(targetName(pooler('liveproject'))).toBe('liveproject');
    expect(targetName(new URL('postgres://postgres:pw@db.liveproject.supabase.co:5432/postgres'))).toBe(
      'liveproject',
    );
    expect(targetName(new URL('postgres://postgres:pw@localhost:5432/postgres'))).toBe('localhost');
  });

  test('apply and revert refuse another project on the same host, or the wrong --target', () => {
    const live = pooler('liveproject');
    const recorded = databaseIdentity(live);
    expect(() => {
      requireTarget(['apply', 'plan.json', '--target', 'liveproject'], live, recorded);
    }).not.toThrow();
    expect(() => {
      requireTarget(['apply', 'plan.json', '--target', 'copyproject'], pooler('copyproject'), recorded);
    }).toThrow('make a new plan on this database');
    expect(() => {
      requireTarget(
        ['apply', 'plan.json', '--target', 'aws-0-eu-central-1.pooler.supabase.com'],
        live,
        recorded,
      );
    }).toThrow('--target must name the database');
    expect(() => {
      requireTarget(['apply', 'plan.json'], live, recorded);
    }).toThrow('--target must name the database');
  });
});

/*
 * Found on the live database (2026-12-20): given `$1::timestamptz`, the `postgres` client sends the parameter as a
 * timestamptz and turns the text into a JavaScript Date first, which keeps milliseconds only. Postgres keeps
 * microseconds, so a revision check never matched and the apply stopped ("was not written"), and revert would have
 * restored cut times. PGlite passes the text as is, so only this check sees it: a time goes in as `$1::text::timestamptz`
 */
test('the conversion scripts send times as text, which keeps their microseconds', () => {
  for (const script of ['convert-units-v5.ts', 'convert-boards-v5.ts']) {
    const source = readFileSync(new URL(`../../scripts/${script}`, import.meta.url), 'utf8');
    expect(source, script).toContain('::text::timestamptz');
    expect(source.match(/\$\d+::timestamptz/g), script).toBeNull();
  }
});
