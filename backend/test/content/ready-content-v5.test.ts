// Step 9d: what the version 5 demo loads, and what keeps it apart from the live app.
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';
import { loadConfig } from '../../src/config/env.ts';
import { createContainer } from '../../src/container.ts';
import { createV5DemoContainer } from '../../src/container-v5.ts';
import { ContentError } from '../../src/content/ready-content.ts';
import { loadReadyContentV5 } from '../../src/content/ready-content-v5.ts';
import { memoryLogger } from '../fixtures/app.ts';

const CONTENT = new URL('../../content/', import.meta.url);
const temporary: string[] = [];
afterAll(async () => {
  for (const dir of temporary) await rm(dir, { recursive: true, force: true });
});

describe('loadReadyContentV5', () => {
  test('is the four production units, in Hebrew and Arabic, in the order of their numbers', async () => {
    const { units, translations } = await loadReadyContentV5();
    expect(units.map(({ id }) => id)).toEqual(['stranger', 'bully', 'share', 'feed']);
    expect(units.every(({ lang }) => lang === 'he')).toBe(true);
    expect(translations.map(({ id }) => id).sort()).toEqual(['bully', 'feed', 'share', 'stranger']);
    expect(translations.every(({ lang }) => lang === 'ar')).toBe(true);
    expect(units.map(({ n }) => n)).toEqual([...units.map(({ n }) => n)].sort((a, b) => (a ?? 0) - (b ?? 0)));
  });

  test('reads only the version 5 documents and the feed: nothing of the live content', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'beesafe-v5-'));
    temporary.push(dir);
    for (const lang of ['he', 'ar'] as const) {
      await cp(new URL(`${lang}/v5-units/`, CONTENT), join(dir, lang, 'v5-units'), { recursive: true });
      await cp(new URL(`${lang}/feed-posts.json`, CONTENT), join(dir, lang, 'feed-posts.json'));
    }
    /* No units.json, no phone-cases, bee-kingdoms, time-machines, swarms or dev-units.json */
    const { units } = await loadReadyContentV5(dir);
    expect(units).toHaveLength(4);
  });

  test('stops on a document that does not fit the template, with its file and the problem', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'beesafe-v5-'));
    temporary.push(dir);
    await cp(new URL('he/', CONTENT), join(dir, 'he'), { recursive: true });
    await writeFile(
      join(dir, 'he', 'v5-units', 'bully.json'),
      JSON.stringify({ templateVersion: 5, lang: 'he' }),
    );
    await expect(loadReadyContentV5(dir)).rejects.toThrow(ContentError);
    await expect(loadReadyContentV5(dir)).rejects.toThrow(
      /bully\.json does not fit the version 5 unit template/,
    );
  });

  test('stops on a translation that changes more than the texts', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'beesafe-v5-'));
    temporary.push(dir);
    await cp(CONTENT, join(dir), { recursive: true });
    const file = join(dir, 'ar', 'v5-units', 'bully.json');
    const { readFileSync } = await import('node:fs');
    const unit = JSON.parse(readFileSync(file, 'utf8')) as { s1: { connections: unknown[] } };
    unit.s1.connections.pop();
    await writeFile(file, JSON.stringify(unit));
    await expect(loadReadyContentV5(dir)).rejects.toThrow(/not a faithful translation|does not fit/);
  });
});

describe('the demo is separate from the live app', () => {
  test('the settings refuse it in production and with Supabase storage', () => {
    const base = { UNITS_V5_DEMO: 'true' };
    expect(loadConfig(base).UNITS_V5_DEMO).toBe(true);
    expect(loadConfig({}).UNITS_V5_DEMO).toBe(false);
    expect(() => loadConfig({ ...base, NODE_ENV: 'production' })).toThrow(/UNITS_V5_DEMO/);
    expect(() =>
      loadConfig({ ...base, DATA_STORE: 'supabase', DATABASE_URL: 'postgres://u:p@localhost/db' }),
    ).toThrow(/UNITS_V5_DEMO/);
  });

  test('the demo container refuses production and Supabase even when given them directly', async () => {
    const { logger } = memoryLogger();
    const settings = {
      LOGIN_ID_HMAC_KEY: undefined,
      SUPABASE_URL: undefined,
      SUPABASE_PUBLISHABLE_KEY: undefined,
    };
    await expect(createV5DemoContainer({ ...settings, NODE_ENV: 'production' }, logger)).rejects.toThrow(
      /cannot run in production/,
    );
    await expect(createV5DemoContainer({ ...settings, DATA_STORE: 'supabase' }, logger)).rejects.toThrow(
      /Supabase/,
    );
  });

  test('the live container refuses to start with the demo flag: one mode at a time', async () => {
    const { logger } = memoryLogger();
    await expect(
      createContainer({ DATA_STORE: 'memory', DATA_FILE: '', UNITS_V5_DEMO: true }, logger),
    ).rejects.toThrow(/createV5DemoContainer/);
  });

  test('the demo writes no file: its data is in memory, whatever the settings say', async () => {
    const { logger } = memoryLogger();
    const container = await createV5DemoContainer({ DATA_STORE: 'file' }, logger);
    /* A repository of the live units does not exist in it */
    expect(container.repositories).not.toHaveProperty('units');
  });
});
