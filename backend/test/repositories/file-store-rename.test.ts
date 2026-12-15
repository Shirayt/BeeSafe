// How FileStore handles a rename that fails, which happens on Windows when another program has the file open.
// node:fs/promises is replaced with a copy whose rename the tests can make fail.
import type * as fs from 'node:fs/promises';
import { readdir, readFile, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { beforeEach, expect, test, vi } from 'vitest';
import { FileStore, RENAME_TRIES } from '../../src/repositories/local/file-store.ts';
import { temporaryFolder } from '../fixtures/temporary-folder.ts';

vi.mock('node:fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof fs>();
  return { ...actual, rename: vi.fn(actual.rename) };
});

const failure = (code: string) => Object.assign(new Error(`${code}: the file is in use`), { code });

beforeEach(() => {
  vi.mocked(rename).mockClear();
});

test('a rename that fails because the file is in use is tried again, and the write succeeds', async () => {
  const file = join(await temporaryFolder(), 'data.json');
  const store = await FileStore.open(file);
  vi.mocked(rename).mockRejectedValueOnce(failure('EPERM')).mockRejectedValueOnce(failure('EBUSY'));
  await store.write((data) =>
    data.feedReactions.push({
      playerId: 'a',
      postId: 'p1',
      kind: 'thanks',
      createdAt: '2026-12-14T08:00:00.000Z',
    }),
  );
  expect(rename).toHaveBeenCalledTimes(3);
  expect(JSON.parse(await readFile(file, 'utf8'))).toMatchObject({ feedReactions: [{ postId: 'p1' }] });
});

test(`after ${String(RENAME_TRIES)} tries, or on another error, the write fails, changes nothing and leaves no temporary file`, async () => {
  const folder = await temporaryFolder();
  const store = await FileStore.open(join(folder, 'data.json'));
  for (const fail of [
    () => vi.mocked(rename).mockRejectedValue(failure('EPERM')),
    () => vi.mocked(rename).mockRejectedValueOnce(failure('ENOSPC')),
  ]) {
    vi.mocked(rename).mockClear();
    fail();
    await expect(store.write((data) => data.players.length)).rejects.toThrow('the file is in use');
    vi.mocked(rename).mockReset();
    expect(await readdir(folder)).toEqual([]);
  }
  expect(await store.read((data) => data.players)).toEqual([]);
}, 10_000);
