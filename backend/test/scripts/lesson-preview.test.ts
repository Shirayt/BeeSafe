// The preview script with a scripted model: no network, and reports in a temporary folder
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { main, PREVIEW_CASES, previewReport, type PreviewResult } from '../../scripts/lesson-preview.ts';
import type { GenerationPlugins } from '../../src/generation/setup.ts';
import { fails, lessonModel, MARK, rewrites } from '../fixtures/lesson-model.ts';
import { temporaryFolder } from '../fixtures/temporary-folder.ts';

const KEY = 'sk-test-never-written';
const ENV = {
  GENERATION_PROVIDER: 'acme-vendor',
  GENERATION_API_KEY: KEY,
  GENERATION_MODEL: 'acme-large',
  GENERATION_MODERATOR: 'acme-check',
  DATABASE_URL: 'postgres://never-read',
};

async function setUp() {
  const model = lessonModel();
  const keys: string[] = [];
  const plugins: GenerationPlugins = {
    transports: {
      'acme-vendor': (key) => {
        keys.push(key);
        return model.ai.transport;
      },
    },
    moderators: { 'acme-check': ({ transport }) => transport.moderator },
  };
  const outDir = join(await temporaryFolder(), 'reports');
  const printed: string[] = [];
  const run = (argv: string[], env: Record<string, string | undefined> = ENV) =>
    main(argv, { env, plugins, outDir, print: (text) => printed.push(text) });
  const report = async () => {
    const [name = '', ...others] = await readdir(outDir);
    expect(others).toEqual([]);
    return readFile(join(outDir, name), 'utf8');
  };
  return { model, keys, outDir, printed, run, report };
}

test('there are 12 different cases: each request, with its age and its duration, and each stage', () => {
  expect(PREVIEW_CASES.map(({ n }) => n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  expect(new Set(PREVIEW_CASES.map((each) => `${each.ageGroup}/${String(each.focusStage)}`)).size).toBe(12);
  expect(new Set(PREVIEW_CASES.map(({ ageGroup }) => ageGroup))).toEqual(
    new Set(['10-12', '13-15', '16-18']),
  );
  for (const [i, ageGroup, duration] of [
    [0, '10-12', 15],
    [4, '13-15', 20],
    [8, '16-18', 10],
  ] as const) {
    const cases = PREVIEW_CASES.slice(i, i + 4);
    expect(cases.map(({ focusStage }) => focusStage)).toEqual([1, 2, 3, 4]);
    expect(new Set(cases.map(({ request }) => request)).size).toBe(1);
    for (const each of cases) expect(each).toMatchObject({ ageGroup, duration });
  }
  expect(new Set(PREVIEW_CASES.map(({ request }) => request)).size).toBe(3);
});

describe('the report', () => {
  const result: PreviewResult = {
    case: { n: 2, request: 'בקשה של מורה', ageGroup: '10-12', focusStage: 2, duration: 15 },
    source: 'adapted',
    outcome: 'ok',
    attempts: 2,
    ms: 12_340,
    inputTokens: 1500,
    outputTokens: 900,
    problems: ['opening-1:length'],
    sections: [
      {
        id: 'opening-1',
        title: 'פתיח',
        original: 'שורה 1\nשורה 2',
        adapted: 'נוסח חדש',
        fixedText: 'משפט קבוע',
      },
    ],
  };
  const report = (each: PreviewResult) =>
    previewReport({ model: 'acme-large', promptVersion: 1, date: new Date('2026-12-23T10:00:00Z') }, [each]);

  test('an adapted case: the header, the summary, both texts and an empty checklist', () => {
    const text = report(result);
    expect(text).toContain('- Model: acme-large\n- Prompt version: 1\n- Date: 2026-12-23T10:00:00.000Z');
    expect(text).toContain('| 2 | 10-12 | 2 | 15 | adapted | 2 | 12.3 | 1500 | 900 | opening-1:length |');
    expect(text).toContain('> שורה 1  \n> שורה 2  ');
    expect(text.indexOf('נוסח חדש')).toBeGreaterThan(text.indexOf('שורה 2'));
    expect(text).toContain('> בקשה של מורה  ');
    expect(text.indexOf('> משפט קבוע  ')).toBeGreaterThan(text.indexOf('נוסח חדש'));
    expect(text).not.toContain('NOT ADAPTED');
    expect(text.match(/- \[ \] .+/g)).toEqual([
      '- [ ] meaning kept',
      '- [ ] nothing harmful or embarrassing',
      '- [ ] fits the age',
      '- [ ] follows the request',
      '- [ ] usable without major editing',
    ]);
  });

  test('a base case: the original, NOT ADAPTED and the problem codes', () => {
    const text = report({ ...result, source: 'base', outcome: 'problems' });
    expect(text).toContain('**NOT ADAPTED** (problems). Problems: opening-1:length');
    expect(text).toContain('> שורה 1  ');
    expect(text).not.toContain('נוסח חדש');
    expect(text.match(/- \[ \] /g)).toHaveLength(5);
  });
});

test('--dry-run lists the cases, with no call, no file and no settings', async () => {
  const { model, keys, outDir, printed, run } = await setUp();
  await run(['--dry-run']);
  await run(['--dry-run', '--case', '3'], {});
  expect(printed).toHaveLength(13);
  expect(keys).toEqual([]);
  expect(model.calls).toEqual([]);
  await expect(readdir(outDir)).rejects.toThrow('ENOENT');
});

test('--case runs one case, and the report and the output have no key and no other setting', async () => {
  const { model, keys, outDir, printed, run, report } = await setUp();
  await run(['--case', '5']);
  expect(keys).toEqual([KEY]);
  expect(model.calls).toHaveLength(1);
  const text = await report();
  expect(text).toContain('## Case 5: age 13-15, stage 1, 20 minutes');
  expect(text).toContain(MARK);
  expect(printed).toHaveLength(2);
  expect(printed[0]).toContain(outDir);
  expect(printed.join()).not.toMatch(/\p{Script=Hebrew}/u);
  /* The model's name is in the header, as asked */
  for (const secret of [KEY, ENV.GENERATION_PROVIDER, ENV.GENERATION_MODERATOR, ENV.DATABASE_URL])
    expect(text + printed.join()).not.toContain(secret);
});

test('a failed case is recorded, and the run goes on', async () => {
  const { model, run, report } = await setUp();
  model.answer((call) => (model.calls.length === 2 ? fails(call) : rewrites(call)));
  await run([]);
  expect(model.calls).toHaveLength(12);
  const text = await report();
  expect(text.match(/^## Case /gm)).toHaveLength(12);
  expect(text.match(/^\*\*NOT ADAPTED\*\*/gm)).toEqual(['**NOT ADAPTED**']);
  expect(text).toContain('| 2 | 10-12 | 2 | 15 | base (provider) | 1 |');
});

describe('settings that are not a real model with a moderator', () => {
  test.each([
    [{}, ['GENERATION_PROVIDER', 'GENERATION_API_KEY', 'GENERATION_MODEL', 'GENERATION_MODERATOR']],
    [{ ...ENV, GENERATION_PROVIDER: 'other-vendor' }, ['GENERATION_PROVIDER']],
    [{ ...ENV, GENERATION_API_KEY: '' }, ['GENERATION_API_KEY']],
    [{ ...ENV, GENERATION_MODEL: undefined }, ['GENERATION_MODEL']],
    [{ ...ENV, GENERATION_MODERATOR: 'other-check' }, ['GENERATION_MODERATOR']],
    [{ ...ENV, GENERATION_REASONING_EFFORT: 'other-effort' }, ['GENERATION_REASONING_EFFORT']],
  ])('%#: the message names them, without their values', async (env, names) => {
    const { model, outDir, run } = await setUp();
    const error: unknown = await run([], env).catch((e: unknown) => e);
    const { message } = error as Error;
    expect(message.match(/GENERATION_[A-Z_]+/g)).toEqual(names);
    expect(message).not.toMatch(/acme|other-|sk-/);
    expect(model.calls).toEqual([]);
    await expect(readdir(outDir)).rejects.toThrow('ENOENT');
  });

  test('a case that does not exist is refused', async () => {
    const { run } = await setUp();
    await expect(run(['--case', '13'])).rejects.toThrow('from 1 to 12');
  });
});
