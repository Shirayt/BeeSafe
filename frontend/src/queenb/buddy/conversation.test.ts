import { expect, test } from 'vitest';
import type { Reply } from './answers.ts';
import { conversationReducer, EMPTY_CONVERSATION, endsWithSafetyReply } from './conversation.ts';

const reply = (overrides: Partial<Reply> = {}): Reply => ({
  text: 'תשובה',
  expression: 'happy',
  safe: false,
  calls: [],
  immediate: false,
  source: 'ready',
  ...overrides,
});

test('a question waits for its answer, and the answer ends the waiting', () => {
  const asked = conversationReducer(EMPTY_CONVERSATION, {
    type: 'asked',
    text: 'שאלה',
    thinking: true,
  });
  expect(asked.thinking).toBe(true);
  expect(asked.messages).toEqual([{ id: 0, from: 'me', text: 'שאלה', safe: false, calls: [], shared: true }]);
  const answered = conversationReducer(asked, { type: 'answered', reply: reply() });
  expect(answered.thinking).toBe(false);
  expect(answered.messages.map(({ id, from }) => [id, from])).toEqual([
    [0, 'me'],
    [1, 'queenb'],
  ]);
});

test('a safety reply keeps its help lines, and the questions after it are the ones for it', () => {
  const asked = conversationReducer(EMPTY_CONVERSATION, {
    type: 'asked',
    text: 'שאלה',
    thinking: false,
  });
  const answered = conversationReducer(asked, {
    type: 'answered',
    reply: reply({ safe: true, calls: ['hotline', 'eran'] }),
  });
  expect(answered.messages[1]).toMatchObject({ safe: true, calls: ['hotline', 'eran'] });
  expect(endsWithSafetyReply(answered)).toBe(true);
  expect(endsWithSafetyReply(asked)).toBe(false);
  expect(endsWithSafetyReply(EMPTY_CONVERSATION)).toBe(false);
});

test('only the last twenty messages are kept, and an ID is never used twice', () => {
  let conversation = EMPTY_CONVERSATION;
  for (let i = 0; i < 30; i++)
    conversation = conversationReducer(conversation, {
      type: 'asked',
      text: String(i),
      thinking: false,
    });
  expect(conversation.messages).toHaveLength(20);
  expect(conversation.messages[0]?.text).toBe('10');
  expect(new Set(conversation.messages.map(({ id }) => id)).size).toBe(20);
});

test('a safety reply, hers or the server’s, and the message it answered are never sent as history', () => {
  let conversation = conversationReducer(EMPTY_CONVERSATION, {
    type: 'asked',
    text: 'שאלה',
    thinking: false,
  });
  conversation = conversationReducer(conversation, { type: 'answered', reply: reply() });
  conversation = conversationReducer(conversation, { type: 'asked', text: 'גילוי', thinking: true });
  expect(conversation.messages.at(-1)?.shared).toBe(true);
  conversation = conversationReducer(conversation, { type: 'answered', reply: reply({ source: 'safety' }) });
  expect(conversation.messages.map(({ text, shared }) => [text, shared])).toEqual([
    ['שאלה', true],
    ['תשובה', true],
    ['גילוי', false],
    ['תשובה', false],
  ]);
});

test('after a concern, the message it answered may be sent once more, her question not', () => {
  let conversation = conversationReducer(EMPTY_CONVERSATION, { type: 'asked', text: 'אולי', thinking: true });
  conversation = conversationReducer(conversation, { type: 'answered', reply: reply({ source: 'concern' }) });
  expect(conversation.messages.map(({ shared }) => shared)).toEqual([true, false]);
});
