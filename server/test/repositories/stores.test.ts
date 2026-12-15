import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { DataFileError, FileStore } from '../../src/repositories/local/file-store.ts';
import { emptyData, InvalidDataError, localDataSchema } from '../../src/repositories/local/local-data.ts';
import { MemoryStore } from '../../src/repositories/local/memory-store.ts';
import type { Store } from '../../src/repositories/local/store.ts';
import { temporaryFolder } from '../fixtures/temporary-folder.ts';

const player = (id: string) => ({
  id,
  currentUnitId: null,
  streak: 0,
  lastVisit: null,
  beeLook: {},
  beeChosen: false,
  allBeeItemsOpen: false,
  allStagesOpen: false,
  closetSeen: 0,
  createdAt: '2026-12-14T08:00:00.000Z',
});

const playerIds = (store: Store) => store.read((data) => data.players.map(({ id }) => id));

const stores: [string, () => Promise<Store>][] = [
  ['MemoryStore', () => Promise.resolve(new MemoryStore())],
  ['FileStore', async () => FileStore.open(join(await temporaryFolder(), 'data.json'))],
];

describe.each(stores)('%s', (_name, open) => {
  test('starts empty', async () => {
    const store = await open();
    expect(await store.read((data) => data)).toEqual(emptyData());
  });

  test('write returns what the change returned, and the change is there for the next read', async () => {
    const store = await open();
    expect(await store.write((data) => data.players.push(player('a')))).toBe(1);
    expect(await playerIds(store)).toEqual(['a']);
  });

  test('a change that throws changes nothing, and the writes after it still run', async () => {
    const store = await open();
    await store.write((data) => data.players.push(player('a')));
    await expect(
      store.write((data) => {
        data.players.push(player('b'));
        throw new Error('broken change');
      }),
    ).rejects.toThrow('broken change');
    expect(await playerIds(store)).toEqual(['a']);
    await store.write((data) => data.players.push(player('c')));
    expect(await playerIds(store)).toEqual(['a', 'c']);
  });

  test('a change that leaves the data in a shape the store does not keep is refused, and changes nothing', async () => {
    const store = await open();
    await store.write((data) => data.players.push(player('a')));
    await expect(
      store.write((data) => {
        Object.assign(data.players[0] ?? {}, { streak: -1 });
      }),
    ).rejects.toThrow(InvalidDataError);
    await expect(
      store.write((data) => {
        Object.assign(data.players[0] ?? {}, { unknownField: 1 });
      }),
    ).rejects.toThrow(/unknownField/);
    expect(await store.read((data) => data.players)).toEqual([player('a')]);
  });

  test('writes started at once run one at a time, in the order they came', async () => {
    const store = await open();
    const ids = Array.from({ length: 20 }, (_, i) => String(i));
    await Promise.all(ids.map((id) => store.write((data) => data.players.push(player(id)))));
    expect(await playerIds(store)).toEqual(ids);
  });
});

describe('FileStore and its file', () => {
  test('a file that does not exist is empty data, and is written, with its folder, on the first write', async () => {
    const file = join(await temporaryFolder(), 'new-folder', 'data.json');
    const store = await FileStore.open(file);
    await store.write((data) => data.players.push(player('a')));
    const saved: unknown = JSON.parse(await readFile(file, 'utf8'));
    expect(localDataSchema.parse(saved).players).toEqual([player('a')]);
  });

  test('the file is formatted JSON that ends with a new line, and opens again as the same data', async () => {
    const file = join(await temporaryFolder(), 'data.json');
    const store = await FileStore.open(file);
    await store.write((data) => data.players.push(player('a')));
    const text = await readFile(file, 'utf8');
    expect(text).toBe(`${JSON.stringify({ ...emptyData(), players: [player('a')] }, null, 2)}\n`);
    const again = await FileStore.open(file);
    expect(await again.read((data) => data)).toEqual(await store.read((data) => data));
  });

  test('a change that throws leaves the file as it was, and no temporary file behind', async () => {
    const folder = await temporaryFolder();
    const file = join(folder, 'data.json');
    const store = await FileStore.open(file);
    await store.write((data) => data.players.push(player('a')));
    const before = await readFile(file, 'utf8');
    await expect(
      store.write(() => {
        throw new Error('broken change');
      }),
    ).rejects.toThrow();
    expect(await readFile(file, 'utf8')).toBe(before);
    expect(await readdir(folder)).toEqual(['data.json']);
  });

  test('a file that is not JSON stops the store with the file and what to do, and is not overwritten', async () => {
    const file = join(await temporaryFolder(), 'data.json');
    await writeFile(file, '{ not json');
    await expect(FileStore.open(file)).rejects.toThrow(DataFileError);
    await expect(FileStore.open(file)).rejects.toThrow(/data\.json is not valid JSON.*npm run data:reset/);
    expect(await readFile(file, 'utf8')).toBe('{ not json');
  });

  test('a file saved with a byte order mark, as some Windows editors do, is read', async () => {
    const file = join(await temporaryFolder(), 'data.json');
    await writeFile(file, `\uFEFF${JSON.stringify({ ...emptyData(), players: [player('a')] })}`);
    const store = await FileStore.open(file);
    expect(await store.read((data) => data.players)).toEqual([player('a')]);
  });

  test('a file in another shape stops the store, and says which field is wrong', async () => {
    const file = join(await temporaryFolder(), 'data.json');
    await writeFile(file, JSON.stringify({ ...emptyData(), players: [{ ...player('a'), streak: -1 }] }));
    await expect(FileStore.open(file)).rejects.toThrow(/not in the shape[\s\S]*players\[0\]\.streak/);
  });
});
