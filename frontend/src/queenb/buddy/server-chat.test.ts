import type { StoredUnit } from '@beesafe/shared';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { server } from '../../test/server.ts';
import type { Reply } from './answers.ts';
import type { Message } from './conversation.ts';
import {
  askServer,
  chatHistoryOf,
  chatPlaceOf,
  replyFromServer,
  resetServerChat,
  serverChatOn,
} from './server-chat.ts';

const fallback: Reply = {
  text: 'no answer',
  expression: 'happy',
  safe: false,
  calls: [],
  immediate: false,
  source: 'none',
};
const message = (id: number, from: Message['from'], text: string, shared = true): Message => ({
  id,
  from,
  text,
  safe: false,
  calls: [],
  shared,
});

beforeEach(() => {
  resetServerChat();
});
afterEach(() => {
  vi.unstubAllEnvs();
});

test('off by default: on only with VITE_QUEENB_CHAT=on, or in the chat mode of the dev server', () => {
  expect(serverChatOn()).toBe(false);
  vi.stubEnv('VITE_QUEENB_CHAT', 'on');
  expect(serverChatOn()).toBe(true);
  vi.unstubAllEnvs();
  vi.stubEnv('MODE', 'chat');
  expect(serverChatOn()).toBe(true);
});

test('the place is sent as the server knows it: the unit by its ID', () => {
  expect(chatPlaceOf({ kind: 'map' })).toEqual({ kind: 'map' });
  expect(chatPlaceOf({ kind: 'closet' })).toEqual({ kind: 'closet' });
  const unit = { id: 'stranger' } as StoredUnit;
  expect(chatPlaceOf({ kind: 'stage', stage: 3, unit, idleHint: true })).toEqual({
    kind: 'stage',
    stage: 3,
    unitId: 'stranger',
  });
});

test('the history is the last six turns that may be sent, each within the longest the server takes', () => {
  const messages = [
    message(0, 'me', 'private', false),
    message(1, 'queenb', 'safety reply', false),
    ...Array.from({ length: 7 }, (_, i) => message(i + 2, i % 2 ? 'queenb' : 'me', `turn ${String(i)}`)),
    message(9, 'queenb', '🐝'.repeat(700)),
  ];
  const history = chatHistoryOf(messages);
  expect(history).toHaveLength(6);
  expect(JSON.stringify(history)).not.toContain('private');
  expect(Array.from(history.at(-1)?.text ?? '')).toHaveLength(600);
});

test('a safety reply from the server gets her calls, as hers do', () => {
  expect(replyFromServer({ reply: 'x', safety: 'selfHarm' })).toMatchObject({
    safe: true,
    calls: ['eran', 'hotline'],
    immediate: true,
    source: 'safety',
  });
  expect(replyFromServer({ reply: 'x', safety: 'personalInfo' })).toMatchObject({ safe: false, calls: [] });
  expect(replyFromServer({ reply: 'x' })).toMatchObject({ source: 'server', safe: false, calls: [] });
});

test('leaving the page aborts the question: the answer is her line, never an error', async () => {
  server.use(http.post('/api/queenb/chat', () => HttpResponse.json({ reply: 'late' })));
  const controller = new AbortController();
  controller.abort();
  const asked = await askServer(
    { message: 'x', messages: [], place: { kind: 'map' }, lang: 'he' },
    () => fallback,
    controller.signal,
  );
  expect(asked).toEqual({ reply: fallback, trace: { source: 'local fallback', error: 'cancelled' } });
});

test('a 503 of a local development server says why, as a fixed code; anything else in its details is dropped', async () => {
  const ask = async (details: unknown) => {
    server.use(
      http.post('/api/queenb/chat', () =>
        HttpResponse.json(
          { error: { code: 'chat_unavailable', message: 'x', ...(details !== undefined && { details }) } },
          { status: 503 },
        ),
      ),
    );
    const asked = await askServer(
      { message: 'x', messages: [], place: { kind: 'map' }, lang: 'he' },
      () => fallback,
      new AbortController().signal,
    );
    return asked.trace;
  };
  expect(await ask({ reason: 'GeminiError:quota' })).toEqual({
    source: 'local fallback',
    error: 'chat_unavailable (GeminiError:quota)',
  });
  expect(await ask(undefined)).toEqual({ source: 'local fallback', error: 'chat_unavailable' });
  expect(await ask({ reason: 'a sentence, with words' })).toEqual({
    source: 'local fallback',
    error: 'chat_unavailable',
  });
});
