// Step 9d: what the version 5 demo loads, and what keeps it apart from the live app.
import { cp, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';
import { ContentError } from '../../legacy/content/ready-content.ts';
import { loadReadyContentV5 } from '../../src/content/ready-content-v5.ts';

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
