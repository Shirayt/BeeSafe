import { createLocalSharedRepositories } from '../../src/repositories/local/create-local-shared-repositories.ts';
// The local repositories, on both stores: every contract, plus what only these implementations do.
import { join } from 'node:path';
import { describe, expect, test, vi } from 'vitest';
import { FileStore } from '../../src/repositories/local/file-store.ts';
import { MemoryStore } from '../../src/repositories/local/memory-store.ts';
import { content } from '../fixtures/content.ts';
import { temporaryFolder } from '../fixtures/temporary-folder.ts';
import { classLessonsRepositoryContract } from './contracts/class-lessons.contract.ts';
import { classSnapshotsRepositoryContract } from './contracts/class-snapshots.contract.ts';
import { educationContract } from './contracts/education.contract.ts';
import { feedRepositoryContract } from './contracts/feed.contract.ts';
import { playersRepositoryContract } from './contracts/players.contract.ts';
import { scoresRepositoryContract } from './contracts/scores.contract.ts';
import { sessionsContract } from './contracts/sessions.contract.ts';
import type { SetUp } from './contracts/setup.ts';
import { stageStateRepositoryContract } from './contracts/stage-state.contract.ts';

const localRepositories = (store: MemoryStore | FileStore, ready: typeof content) =>
  createLocalSharedRepositories(store, new Set(ready.units.map(({ id }) => id)), ready.feedPosts);

const contracts = [
  sessionsContract,
  educationContract,
  playersRepositoryContract,
  scoresRepositoryContract,
  stageStateRepositoryContract,
  feedRepositoryContract,
  classSnapshotsRepositoryContract,
  classLessonsRepositoryContract,
];

const stores: [string, SetUp][] = [
  ['on a MemoryStore', () => Promise.resolve(localRepositories(new MemoryStore(), content))],
  [
    'on a FileStore',
    async () => localRepositories(await FileStore.open(join(await temporaryFolder(), 'data.json')), content),
  ],
];

describe.each(stores)('the local repositories %s', (_name, setUp) => {
  for (const contract of contracts) contract(setUp);
});

test('findOrCreate writes only when it creates the player', async () => {
  const store = new MemoryStore();
  const write = vi.spyOn(store, 'write');
  const { players } = localRepositories(store, content);
  await players.findOrCreate('player-1');
  await players.findOrCreate('player-1');
  await players.findById('player-1');
  expect(write).toHaveBeenCalledOnce();
});
