import { QUEENB_CHAT_LIMITS, type QueenbChatRequest } from '@beesafe/shared';
import { expect, test, vi } from 'vitest';
import { ChatLimits } from '../../src/queenb/chat-limits.ts';
import type { ChatProvider } from '../../src/queenb/chat-provider.ts';
import { FAKE_REPLIES, FakeChatProvider } from '../../src/queenb/fake-chat-provider.ts';
import type { ChatContextSource } from '../../src/queenb/context/game-context-builder.ts';
import type { GameContext } from '../../src/queenb/context/game-context.ts';
import { QueenbChatService } from '../../src/services/queenb-chat.service.ts';

const request: QueenbChatRequest = { message: 'hi', lang: 'en', place: { kind: 'map' } };
const now = () => new Date('2026-12-20T10:00:00Z');
const viewer = { playerId: 'a', role: 'student' } as const;
const mapContext: GameContext = { place: 'map', guidesLang: 'en', unit: null, stage: null };
const contextSource = (
  build: ChatContextSource['build'] = () => Promise.resolve(mapContext),
): ChatContextSource => ({
  build,
});

function service(
  provider: ChatProvider = new FakeChatProvider(),
  enabled = true,
  timeoutMs?: number,
  context: ChatContextSource = contextSource(),
) {
  return new QueenbChatService({
    provider,
    context,
    limits: new ChatLimits({ perMinute: 2, perDay: 10, allPerDay: 100 }),
    enabled,
    now,
    ...(timeoutMs !== undefined && { timeoutMs }),
  });
}

const provider = (reply: ChatProvider['reply']): ChatProvider => ({ name: 'test', reply });

test('replies with what the provider wrote', async () => {
  expect(await service().reply(viewer, request)).toBe(FAKE_REPLIES.en);
});

test('off, it answers 503 chat_disabled and asks no provider', async () => {
  const reply = vi.fn<ChatProvider['reply']>();
  const chat = service(provider(reply), false);
  expect(() => {
    chat.checkEnabled();
  }).toThrow(expect.objectContaining({ status: 503, code: 'chat_disabled' }) as Error);
  await expect(chat.reply(viewer, request)).rejects.toMatchObject({ status: 503, code: 'chat_disabled' });
  expect(reply).not.toHaveBeenCalled();
});

test('past the limit it answers 429, and the provider is not asked', async () => {
  const reply = vi.fn<ChatProvider['reply']>().mockResolvedValue({ text: 'ok' });
  const chat = service(provider(reply));
  await chat.reply(viewer, request);
  await chat.reply(viewer, request);
  await expect(chat.reply(viewer, request)).rejects.toMatchObject({ status: 429, code: 'chat_rate_limited' });
  expect(reply).toHaveBeenCalledTimes(2);
});

test("a provider's error becomes 503 chat_unavailable, without its message or the error itself", async () => {
  const failing = provider(() => Promise.reject(new TypeError('could not answer "my secret message"')));
  const error: unknown = await service(failing)
    .reply(viewer, request)
    .catch((caught: unknown) => caught);
  expect(error).toMatchObject({ status: 503, code: 'chat_unavailable', reason: 'TypeError' });
  expect((error as Error).cause).toBeUndefined();
  expect(JSON.stringify(error) + String(error)).not.toContain('secret');
});

test('an empty reply is 503; a long one is cut to the longest a reply may be', async () => {
  await expect(
    service(provider(() => Promise.resolve({ text: '   ' }))).reply(viewer, request),
  ).rejects.toMatchObject({ status: 503, code: 'chat_unavailable', reason: 'empty_reply' });
  const long = await service(provider(() => Promise.resolve({ text: '🐝'.repeat(1000) }))).reply(
    viewer,
    request,
  );
  expect(Array.from(long)).toHaveLength(QUEENB_CHAT_LIMITS.reply);
  expect(long).toBe('🐝'.repeat(QUEENB_CHAT_LIMITS.reply));
});

test('a provider that does not answer in time is aborted and answered with 503', async () => {
  let signal: AbortSignal | undefined;
  const hanging = provider((_input, abort) => {
    signal = abort;
    return new Promise(() => undefined);
  });
  await expect(service(hanging, true, 20).reply(viewer, request)).rejects.toMatchObject({
    status: 503,
    code: 'chat_unavailable',
    reason: 'TimeoutError:23',
  });
  expect(signal?.aborted).toBe(true);
});

test('the provider gets the optimized prompt that chat-input.ts made', async () => {
  const reply = vi.fn<ChatProvider['reply']>().mockResolvedValue({ text: 'ok' });
  await service(provider(reply)).reply(viewer, {
    ...request,
    history: [{ from: 'queenb', text: 'hello' }],
    place: { kind: 'stage', stage: 2, unitId: 'stranger' },
  });
  const [input] = reply.mock.calls[0] ?? [];
  expect(input).toMatchObject({
    lang: 'en',
    maxOutputTokens: 350,
    prompt: { message: 'hi', history: [{ from: 'queenb', text: 'hello' }], context: 'PLACE: map' },
  });
  expect(reply.mock.calls[0]?.[1]).toBeInstanceOf(AbortSignal);
});

test('the context is built for the viewer, the place and the language, after the limit and only then', async () => {
  const build = vi.fn<ChatContextSource['build']>().mockResolvedValue(mapContext);
  const chat = service(new FakeChatProvider(), true, undefined, contextSource(build));
  const place = { kind: 'stage', stage: 3, unitId: 'bully' } as const;
  await chat.reply(viewer, { ...request, place });
  await chat.reply(viewer, { ...request, place });
  await expect(chat.reply(viewer, { ...request, place })).rejects.toMatchObject({ status: 429 });
  expect(build).toHaveBeenCalledTimes(2);
  expect(build).toHaveBeenCalledWith(viewer, place, 'en');
});

test('a unit the player may not see is a 404, and the provider is not asked', async () => {
  const { NotFoundError } = await import('../../src/errors/app-error.ts');
  const reply = vi.fn<ChatProvider['reply']>();
  const chat = service(
    provider(reply),
    true,
    undefined,
    contextSource(() => Promise.reject(new NotFoundError('unit_not_found', 'Unit not found'))),
  );
  await expect(chat.reply(viewer, request)).rejects.toMatchObject({ status: 404, code: 'unit_not_found' });
  expect(reply).not.toHaveBeenCalled();
});
