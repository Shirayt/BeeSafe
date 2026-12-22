import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { DataFileError, FileStore } from '../../src/repositories/local/file-store.ts';
import {
  emptyData,
  inactiveAccount,
  type LocalData,
  InvalidDataError,
  localDataSchema,
} from '../../src/repositories/local/local-data.ts';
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
  beeName: null,
  welcomeStep: null,
  allBeeItemsOpen: false,
  allStagesOpen: false,
  closetSeen: 0,
  createdAt: '2026-12-14T08:00:00.000Z',
});

function addPlayer(data: LocalData, id: string): number {
  const row = player(id);
  data.accounts.push(inactiveAccount(row));
  return data.players.push(row);
}

test('format 4 requires exactly one account for each player', () => {
  const row = player('a');
  const valid = { ...emptyData(), players: [row], accounts: [inactiveAccount(row)] };
  expect(localDataSchema.safeParse(valid).success).toBe(true);
  for (const invalid of [
    { accounts: [] },
    { players: [row, row] },
    { accounts: [inactiveAccount(player('b'))] },
  ]) {
    expect(() => new MemoryStore({ ...valid, ...invalid })).toThrow(InvalidDataError);
  }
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
    expect(await store.write((data) => addPlayer(data, 'a'))).toBe(1);
    expect(await playerIds(store)).toEqual(['a']);
  });

  test('a change that throws changes nothing, and the writes after it still run', async () => {
    const store = await open();
    await store.write((data) => addPlayer(data, 'a'));
    await expect(
      store.write((data) => {
        addPlayer(data, 'b');
        throw new Error('broken change');
      }),
    ).rejects.toThrow('broken change');
    expect(await playerIds(store)).toEqual(['a']);
    await store.write((data) => addPlayer(data, 'c'));
    expect(await playerIds(store)).toEqual(['a', 'c']);
  });

  test('a change that leaves the data in a shape the store does not keep is refused, and changes nothing', async () => {
    const store = await open();
    await store.write((data) => addPlayer(data, 'a'));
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
    await Promise.all(ids.map((id) => store.write((data) => addPlayer(data, id))));
    expect(await playerIds(store)).toEqual(ids);
  });
});

describe('FileStore and its file', () => {
  test('a file that does not exist is empty data, and is written, with its folder, on the first write', async () => {
    const file = join(await temporaryFolder(), 'new-folder', 'data.json');
    const store = await FileStore.open(file);
    await store.write((data) => addPlayer(data, 'a'));
    const saved: unknown = JSON.parse(await readFile(file, 'utf8'));
    expect(localDataSchema.parse(saved).players).toEqual([player('a')]);
  });

  test('the file is formatted JSON that ends with a new line, and opens again as the same data', async () => {
    const file = join(await temporaryFolder(), 'data.json');
    const store = await FileStore.open(file);
    await store.write((data) => addPlayer(data, 'a'));
    const text = await readFile(file, 'utf8');
    expect(text).toBe(
      `${JSON.stringify({ ...emptyData(), players: [player('a')], accounts: [inactiveAccount(player('a'))] }, null, 2)}\n`,
    );
    const again = await FileStore.open(file);
    expect(await again.read((data) => data)).toEqual(await store.read((data) => data));
  });

  test('a change that throws leaves the file as it was, and no temporary file behind', async () => {
    const folder = await temporaryFolder();
    const file = join(folder, 'data.json');
    const store = await FileStore.open(file);
    await store.write((data) => addPlayer(data, 'a'));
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
    await writeFile(
      file,
      `\uFEFF${JSON.stringify({ ...emptyData(), players: [player('a')], accounts: [inactiveAccount(player('a'))] })}`,
    );
    const store = await FileStore.open(file);
    expect(await store.read((data) => data.players)).toEqual([player('a')]);
  });

  test('a file in another shape stops the store, and says which field is wrong', async () => {
    const file = join(await temporaryFolder(), 'data.json');
    await writeFile(file, JSON.stringify({ ...emptyData(), players: [{ ...player('a'), streak: -1 }] }));
    await expect(FileStore.open(file)).rejects.toThrow(/not in the shape[\s\S]*players\[0\]\.streak/);
  });

  /* Format 2 (2026-12-16) has no stage 5: the memory game is gone, so its scores are dropped when the file opens */
  const score = (stage: number, bestXp: number) => ({
    playerId: 'a',
    unitId: 'stranger',
    stage,
    bestXp,
    updatedAt: '2026-12-14T10:00:00.000Z',
  });

  test('format 1 upgrades to 4, dropping stage 5 only at the next write', async () => {
    const file = join(await temporaryFolder(), 'data.json');
    const old = {
      units: [],
      stageState: [],
      feedPosts: [],
      feedReactions: [],
      format: 1,
      players: [player('a')],
      stageScores: [score(1, 40), score(4, 30), score(5, 200)],
    };
    await writeFile(file, JSON.stringify(old));
    const store = await FileStore.open(file);
    expect(await store.read((data) => data.format)).toBe(4);
    expect(await store.read((data) => data.stageScores.map(({ stage }) => stage))).toEqual([1, 4]);
    /* Until it is written, the file is as it was */
    expect(JSON.parse(await readFile(file, 'utf8'))).toMatchObject({ format: 1 });
    await store.write((data) => addPlayer(data, 'b'));
    expect(JSON.parse(await readFile(file, 'utf8'))).toMatchObject({ format: 4 });
    expect(localDataSchema.parse(JSON.parse(await readFile(file, 'utf8'))).stageScores).toHaveLength(2);
  });

  test('a file in format 1 with a score of a stage that never existed is still refused', async () => {
    const file = join(await temporaryFolder(), 'data.json');
    await writeFile(
      file,
      JSON.stringify({
        units: [],
        stageState: [],
        feedPosts: [],
        feedReactions: [],
        format: 1,
        players: [player('a')],
        stageScores: [score(6, 10)],
      }),
    );
    await expect(FileStore.open(file)).rejects.toThrow(/not in the shape[\s\S]*stage/);
  });

  test('format 2 preserves game data and creates an inactive account without changing the original file', async () => {
    const file = join(await temporaryFolder(), 'data.json');
    const old = {
      format: 2,
      players: [{ ...player('a'), beeLook: { color: 'mint' } }],
      stageScores: [score(1, 40)],
      stageState: [
        {
          playerId: 'a',
          unitId: 'stranger',
          key: 'case',
          value: { found: true },
          updatedAt: player('a').createdAt,
        },
      ],
      units: [],
      feedPosts: [],
      feedReactions: [],
    };
    await writeFile(file, JSON.stringify(old));
    const store = await FileStore.open(file);
    expect(await store.read((d) => d)).toMatchObject({
      ...old,
      format: 4,
      accounts: [{ playerId: 'a', isActive: false, authUserId: null }],
      assignments: [],
    });
    expect(await readFile(file, 'utf8')).toBe(JSON.stringify(old));
  });

  /* Format 4 (2026-12-19) gives every class its owner */
  const uuid = (n: number) => `40000000-0000-4000-8000-00000000000${String(n)}`;
  const at = player('a').createdAt;
  /** A format 3 file with one class, whose members have these roles; `left` have ended their membership */
  const formatThree = (roles: ('teacher' | 'student')[], left: number[] = []) => {
    const players = roles.map((_, index) => player(uuid(index)));
    return {
      ...emptyData(),
      format: 3,
      players,
      accounts: players.map((row, index) => ({ ...inactiveAccount(row), role: roles[index] })),
      organizations: [
        { id: uuid(7), name: 'School', type: 'school', isActive: true, createdAt: at, updatedAt: at },
      ],
      classes: [
        {
          id: uuid(8),
          name: 'A',
          organizationId: uuid(7),
          academicYear: null,
          createdAt: at,
          archivedAt: null,
        },
      ],
      memberships: players.map((row, index) => ({
        id: uuid(index),
        classId: uuid(8),
        playerId: row.id,
        joinedAt: at,
        leftAt: left.includes(index) ? at : null,
      })),
    };
  };

  test('format 3 gives each class its one active teacher as owner, without changing the original file', async () => {
    const file = join(await temporaryFolder(), 'data.json');
    const old = formatThree(['teacher', 'student', 'teacher'], [0]);
    await writeFile(file, JSON.stringify(old));
    const store = await FileStore.open(file);
    expect(await store.read((data) => data.classes.map(({ ownerId }) => ownerId))).toEqual([uuid(2)]);
    expect(await readFile(file, 'utf8')).toBe(JSON.stringify(old));
  });

  test.each([
    ['two teachers', formatThree(['teacher', 'teacher']), 2],
    ['only a student', formatThree(['student']), 0],
    ['a teacher who left', formatThree(['teacher'], [0]), 0],
  ])('a format 3 class with %s stops the upgrade', async (_case, old, teachers) => {
    const file = join(await temporaryFolder(), 'data.json');
    await writeFile(file, JSON.stringify(old));
    await expect(FileStore.open(file)).rejects.toThrow(
      new RegExp(`exactly one active teacher: "${uuid(8)}" \\(${String(teachers)} teachers\\)`),
    );
  });

  test('a file in a format that does not exist is refused', async () => {
    const file = join(await temporaryFolder(), 'data.json');
    await writeFile(file, JSON.stringify({ ...emptyData(), format: 5 }));
    await expect(FileStore.open(file)).rejects.toThrow(DataFileError);
  });
});
