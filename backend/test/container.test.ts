import { join } from 'node:path';
import { describe, expect, test } from 'vitest';
import { createContainer } from '../src/container.ts';
import { DEFAULT_GEMINI_MODEL } from '../src/queenb/gemini-chat-provider.ts';
import { DEFAULT_OPENAI_MODEL } from '../src/queenb/openai-chat-provider.ts';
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

describe('the chat’s provider', () => {
  const KEY = 'test-key-not-real-0123456789';
  const chatOn = { DATA_STORE: 'memory', DATA_FILE: '', QUEENB_CHAT_ENABLED: true } as const;

  test('is the fake one by default', async () => {
    const { logger, lines } = memoryLogger();
    await createContainer(chatOn, logger);
    expect(lines).toContainEqual(expect.objectContaining({ chatProvider: 'fake' }));
  });

  test('QUEENB_CHAT_PROVIDER=gemini: Gemini, with its model logged and never its key', async () => {
    const { logger, lines } = memoryLogger();
    await createContainer({ ...chatOn, QUEENB_CHAT_PROVIDER: 'gemini', GEMINI_API_KEY: KEY }, logger);
    expect(lines).toContainEqual(
      expect.objectContaining({ chatProvider: 'gemini', model: DEFAULT_GEMINI_MODEL }),
    );
    expect(JSON.stringify(lines)).not.toContain(KEY);
  });

  test('QUEENB_CHAT_PROVIDER=openai: OpenAI, with its model logged and never its key', async () => {
    const { logger, lines } = memoryLogger();
    await createContainer({ ...chatOn, QUEENB_CHAT_PROVIDER: 'openai', OPENAI_API_KEY: KEY }, logger);
    expect(lines).toContainEqual(
      expect.objectContaining({ chatProvider: 'openai', model: DEFAULT_OPENAI_MODEL }),
    );
    expect(JSON.stringify(lines)).not.toContain(KEY);
  });

  test('OpenAI needs its key, and is refused in production until the chat is approved', async () => {
    await expect(
      createContainer({ ...chatOn, QUEENB_CHAT_PROVIDER: 'openai' }, memoryLogger().logger),
    ).rejects.toThrow('needs OPENAI_API_KEY');
    await expect(
      createContainer(
        {
          ...chatOn,
          NODE_ENV: 'production',
          SUPABASE_URL: 'https://example.invalid',
          SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
          LOGIN_ID_HMAC_KEY: '0'.repeat(64),
          QUEENB_CHAT_PROVIDER: 'openai',
          OPENAI_API_KEY: KEY,
        },
        memoryLogger().logger,
      ),
    ).rejects.toThrow('QUEENB_CHAT_PROVIDER=openai is for local testing');
  });

  test('Gemini needs its key, and is refused in production', async () => {
    await expect(
      createContainer({ ...chatOn, QUEENB_CHAT_PROVIDER: 'gemini' }, memoryLogger().logger),
    ).rejects.toThrow('needs GEMINI_API_KEY');
    await expect(
      createContainer(
        {
          ...chatOn,
          NODE_ENV: 'production',
          /* Made-up login settings, so that production gets as far as the chat; nothing is called */
          SUPABASE_URL: 'https://example.invalid',
          SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
          LOGIN_ID_HMAC_KEY: '0'.repeat(64),
          QUEENB_CHAT_PROVIDER: 'gemini',
          GEMINI_API_KEY: KEY,
        },
        memoryLogger().logger,
      ),
    ).rejects.toThrow('QUEENB_CHAT_PROVIDER=gemini is for local testing only');
  });
});
