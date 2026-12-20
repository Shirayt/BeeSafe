// The local repositories, on both stores: every contract, plus what only these implementations do.
import { join } from 'node:path';
import { describe, expect, test, vi } from 'vitest';
import { createLocalRepositories } from '../../legacy/repositories/local/create-local-repositories.ts';
import { FileStore } from '../../src/repositories/local/file-store.ts';
import { emptyData } from '../../src/repositories/local/local-data.ts';
import { MemoryStore } from '../../src/repositories/local/memory-store.ts';
import { content, newUnit } from '../fixtures/content.ts';
import { temporaryFolder } from '../fixtures/temporary-folder.ts';
import { educationContract } from './contracts/education.contract.ts';
import { feedRepositoryContract } from './contracts/feed.contract.ts';
import { playersRepositoryContract } from './contracts/players.contract.ts';
import { scoresRepositoryContract } from './contracts/scores.contract.ts';
import { sessionsContract } from './contracts/sessions.contract.ts';
import type { SetUp } from './contracts/setup.ts';
import { stageStateRepositoryContract } from './contracts/stage-state.contract.ts';
import { unitsRepositoryContract } from './contracts/units.contract.ts';

const contracts = [
  sessionsContract,
  educationContract,
  unitsRepositoryContract,
  playersRepositoryContract,
  scoresRepositoryContract,
  stageStateRepositoryContract,
  feedRepositoryContract,
];

const stores: [string, SetUp][] = [
  ['on a MemoryStore', () => Promise.resolve(createLocalRepositories(new MemoryStore(), content))],
  [
    'on a FileStore',
    async () =>
      createLocalRepositories(await FileStore.open(join(await temporaryFolder(), 'data.json')), content),
  ],
];

describe.each(stores)('the local repositories %s', (_name, setUp) => {
  for (const contract of contracts) contract(setUp);
});

test('on a FileStore, what the repositories saved is there after the store opens again', async () => {
  const file = join(await temporaryFolder(), 'data.json');
  const before = createLocalRepositories(await FileStore.open(file), content);
  const unit = await before.units.create({ unit: newUnit(), createdBy: 'player-1' });
  const player = await before.players.findOrCreate('player-1');
  const score = await before.scores.saveBest({
    playerId: 'player-1',
    unitId: unit.unit.id,
    stage: 1,
    bestXp: 5,
  });

  const after = createLocalRepositories(await FileStore.open(file), content);
  expect(await after.units.findById(unit.unit.id)).toEqual(unit);
  expect(await after.players.findById('player-1')).toEqual(player);
  expect(await after.scores.listByPlayer('player-1')).toEqual([score]);
});

test('a saved unit that no longer fits the template is left out, and reported once', async () => {
  const data = emptyData();
  data.units.push({
    id: 'broken',
    unit: { title: 'שבורה' },
    createdBy: 'player-1',
    createdAt: new Date().toISOString(),
  });
  const warn = vi.fn<(message: string) => void>();
  const { units } = createLocalRepositories(new MemoryStore(data), content, { warn });
  expect(await units.listForPlayer('player-1')).toEqual(content.units);
  expect(await units.findById('broken')).toBeNull();
  expect(warn).toHaveBeenCalledOnce();
  expect(warn.mock.calls[0]?.[0]).toContain('"broken"');
});

test('a saved unit from an older template is read upgraded', async () => {
  const data = emptyData();
  const { templateVersion: _version, lang: _lang, ...version2 } = newUnit();
  data.units.push({
    id: 'old',
    unit: { ...version2, templateVersion: 2 },
    createdBy: 'player-1',
    createdAt: new Date().toISOString(),
  });
  const { units } = createLocalRepositories(new MemoryStore(data), content);
  expect((await units.findById('old'))?.unit).toEqual({ ...newUnit(), id: 'old' });
});

test('IDs and times come from the options, so tests can fix them', async () => {
  const { units } = createLocalRepositories(new MemoryStore(), content, {
    newId: () => 'fixed-id',
    now: () => new Date('2026-12-14T08:00:00.000Z'),
  });
  expect(await units.create({ unit: newUnit(), createdBy: 'player-1' })).toMatchObject({
    unit: { id: 'fixed-id' },
    createdAt: '2026-12-14T08:00:00.000Z',
  });
});

test('findOrCreate writes only when it creates the player', async () => {
  const store = new MemoryStore();
  const write = vi.spyOn(store, 'write');
  const { players } = createLocalRepositories(store, content);
  await players.findOrCreate('player-1');
  await players.findOrCreate('player-1');
  await players.findById('player-1');
  expect(write).toHaveBeenCalledOnce();
});

test('a saved unit from version 3, with its memory game, is read without it and keeps its skills on the unit', async () => {
  const data = emptyData();
  const { skills, ...version4 } = newUnit();
  data.units.push({
    id: 'old3',
    unit: {
      ...version4,
      templateVersion: 3,
      s5: { pairs: [{ situation: 'מצב', response: 'תגובה' }], skills },
    },
    createdBy: 'player-1',
    createdAt: new Date().toISOString(),
  });
  const { units } = createLocalRepositories(new MemoryStore(data), content);
  const read = (await units.findById('old3'))?.unit;
  expect(read).toEqual({ ...newUnit(), id: 'old3' });
  expect(read).not.toHaveProperty('s5');
});
