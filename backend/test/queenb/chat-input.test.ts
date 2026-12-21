import type { ChatTurn } from '@beesafe/shared';
import { expect, test } from 'vitest';
import { buildChatInput } from '../../src/queenb/chat-input.ts';
import type { GameContext } from '../../src/queenb/context/game-context.ts';
import { FAKE_REPLIES, FakeChatProvider } from '../../src/queenb/fake-chat-provider.ts';
import { TOKEN_BUDGET } from '../../src/queenb/optimizer/prompt.ts';

const context: GameContext = { place: 'map', guidesLang: 'he', unit: null, stage: null };

const turns = (count: number): ChatTurn[] =>
  Array.from({ length: count }, (_, i) => ({
    from: i % 2 === 0 ? 'me' : 'queenb',
    text: `turn ${String(i)}`,
  }));

test('the provider is sent only the language, the system instructions, the optimized prompt and the reply’s budget', () => {
  const input = buildChatInput(
    { message: 'hi', history: turns(2), lang: 'he', place: { kind: 'map' } },
    context,
  );
  expect(Object.keys(input).sort()).toEqual(['lang', 'maxOutputTokens', 'prompt', 'system']);
  expect(input.system).toContain('Always answer in Hebrew');
  expect(input.maxOutputTokens).toBe(TOKEN_BUDGET.output);
  expect(input.prompt).toMatchObject({ message: 'hi', context: 'PLACE: map' });
  /* Not the game context itself, nor the history as sent */
  expect(input).not.toHaveProperty('context');
  expect(input).not.toHaveProperty('history');
});

test('with the classified context, the budget is the one given', () => {
  const input = buildChatInput(
    { message: 'hi', history: turns(6), lang: 'he', place: { kind: 'map' } },
    context,
    { context: 10, output: 50 },
    'classified',
  );
  expect(input.maxOutputTokens).toBe(50);
  expect(input.prompt.estimate.context + input.prompt.estimate.history).toBeLessThanOrEqual(10);
});

test('the fake provider replies with its fixed line, in the language asked, Hebrew for any other', async () => {
  const fake = new FakeChatProvider();
  const ask = (lang: string) =>
    fake
      .reply(buildChatInput({ message: 'hi', lang, place: { kind: 'map' } }, context))
      .then((reply) => reply.text);
  expect(await ask('he')).toBe(FAKE_REPLIES.he);
  expect(await ask('ar')).toBe(FAKE_REPLIES.ar);
  expect(await ask('en-US')).toBe(FAKE_REPLIES.en);
  expect(await ask('fr')).toBe(FAKE_REPLIES.he);
  expect(fake.name).toBe('fake');
});
