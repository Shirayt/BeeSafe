import { join } from 'node:path';
import { expect, test } from 'vitest';
import { createContainer } from '../legacy/container.ts';
import { content } from './fixtures/content.ts';
import { memoryLogger } from './fixtures/app.ts';
import { temporaryFolder } from './fixtures/temporary-folder.ts';

test('DATA_STORE=memory: repositories with the ready-made content, and nothing saved anywhere', async () => {
  const { logger, lines } = memoryLogger();
  const { repositories } = await createContainer({ DATA_STORE: 'memory', DATA_FILE: '' }, logger);
  expect(await repositories.units.listForPlayer('player-1')).toEqual(content.units);
  expect(lines).toContainEqual(expect.objectContaining({ dataStore: 'memory' }));
});

test('DATA_STORE=file: what is saved is in DATA_FILE, and there when the server starts again', async () => {
  const file = join(await temporaryFolder(), 'data.json');
  const first = await createContainer({ DATA_STORE: 'file', DATA_FILE: file }, memoryLogger().logger);
  const player = await first.repositories.players.findOrCreate('7b0c5c3e-2f2a-4d5e-9a51-3c1f1e2a9b10');
  const again = await createContainer({ DATA_STORE: 'file', DATA_FILE: file }, memoryLogger().logger);
  expect(await again.repositories.players.findById(player.id)).toEqual(player);
});
