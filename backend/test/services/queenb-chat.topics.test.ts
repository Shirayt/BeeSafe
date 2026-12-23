import type { ClassTopic, QueenbChatRequest } from '@beesafe/shared';
import { expect, test, vi } from 'vitest';
import { ChatLimits } from '../../src/queenb/chat-limits.ts';
import type { ChatInput, ChatProvider } from '../../src/queenb/chat-provider.ts';
import type { GameContext } from '../../src/queenb/context/game-context.ts';
import { FAKE_REPLIES, FakeChatProvider } from '../../src/queenb/fake-chat-provider.ts';
import { TOPIC_INSTRUCTIONS, TOPIC_LINE_TOKENS } from '../../src/queenb/topic-line.ts';
import { QueenbChatService, type TopicSink } from '../../src/services/queenb-chat.service.ts';
import type { UnitViewer } from '../../src/services/unit-access.ts';

/* The class's topics, found by the model in the same call that writes QueenB's reply (docs/class-topic-alerts.md) */

const request: QueenbChatRequest = { message: 'hi', lang: 'en', place: { kind: 'map' } };
const student = { playerId: 'a', role: 'student' } as const;
const teacher = { playerId: 't', role: 'teacher' } as const;
const mapContext: GameContext = { place: 'map', guidesLang: 'en', unit: null, stage: null };

function sink(enabled = true, record: TopicSink['record'] = () => Promise.resolve()) {
  const noted: { viewer: UnitViewer; topics: readonly ClassTopic[] }[] = [];
  return {
    noted,
    sink: {
      enabled,
      record: (viewer: UnitViewer, topics: readonly ClassTopic[]) => {
        noted.push({ viewer, topics });
        return record(viewer, topics);
      },
    } satisfies TopicSink,
  };
}

function chat(provider: ChatProvider, topics?: TopicSink, debug = false) {
  return new QueenbChatService({
    provider,
    context: { build: () => Promise.resolve(mapContext) },
    limits: new ChatLimits({ perMinute: 20, perDay: 100, allPerDay: 1000 }),
    enabled: true,
    now: () => new Date('2026-12-23T10:00:00Z'),
    debug,
    ...(topics && { topics }),
  });
}

/** A provider that writes `text`, and keeps what it was sent */
function writing(text: string) {
  const sent: ChatInput[] = [];
  const provider: ChatProvider = {
    name: 'test',
    reply: (input) => {
      sent.push(input);
      return Promise.resolve({ text });
    },
  };
  return { provider, sent };
}

test('a student’s message asks the model for the topics, and only their names are passed on', async () => {
  const { provider, sent } = writing(
    'That sounds hard. Please tell a trusted adult.\nTOPICS: bullying, sharing',
  );
  const { sink: topics, noted } = sink();
  const response = await chat(provider, topics).reply(student, request);

  expect(response).toEqual({ reply: 'That sounds hard. Please tell a trusted adult.' });
  expect(noted).toEqual([{ viewer: student, topics: ['bullying', 'sharing'] }]);
  const [input] = sent;
  expect(input?.classifyTopics).toBe(true);
  expect(input?.system).toContain(TOPIC_INSTRUCTIONS);
});

test('the topics line asks for a few more output tokens, and only when it is asked for', async () => {
  const asked = writing('ok\nTOPICS: none');
  await chat(asked.provider, sink().sink).reply(student, request);
  const plain = writing('ok');
  await chat(plain.provider).reply(student, request);
  expect(asked.sent[0]?.maxOutputTokens).toBe((plain.sent[0]?.maxOutputTokens ?? 0) + TOPIC_LINE_TOKENS);
});

test('TOPICS: none passes nothing on', async () => {
  const { provider } = writing('Happy to help with the game!\nTOPICS: none');
  const { sink: topics, noted } = sink();
  expect(await chat(provider, topics).reply(student, request)).toEqual({
    reply: 'Happy to help with the game!',
  });
  expect(noted).toEqual([]);
});

test('a teacher’s message, or any while the class topics are off, asks for nothing and passes nothing on', async () => {
  for (const [viewer, enabled] of [
    [teacher, true],
    [student, false],
  ] as const) {
    const { provider, sent } = writing('ok');
    const { sink: topics, noted } = sink(enabled);
    await chat(provider, topics).reply(viewer, request);
    expect(sent[0]?.classifyTopics).toBeUndefined();
    expect(sent[0]?.system).not.toContain('TOPICS');
    expect(noted).toEqual([]);
  }
});

test('the line is never shown, even when it was not asked for, or the model put it mid-reply', async () => {
  for (const text of ['Hi!\nTOPICS: bullying', 'Hi! TOPICS: strangers', 'TOPICS: none\nHi!']) {
    const { provider } = writing(text);
    const { sink: topics, noted } = sink(false);
    expect(await chat(provider, topics).reply(student, request)).toEqual({ reply: 'Hi!' });
    expect(noted).toEqual([]);
  }
});

test('a reply of nothing but the line is an empty reply (503), and its topics still count', async () => {
  const { provider } = writing('TOPICS: selfImage');
  const { sink: topics, noted } = sink();
  await expect(chat(provider, topics).reply(student, request)).rejects.toMatchObject({
    status: 503,
    reason: 'empty_reply',
  });
  expect(noted).toEqual([{ viewer: student, topics: ['selfImage'] }]);
});

test('a failure to keep the topics never costs the child her reply', async () => {
  const { provider } = writing('Hi!\nTOPICS: bullying');
  const { sink: topics } = sink(true, () => Promise.reject(new Error('database down')));
  expect(await chat(provider, topics).reply(student, request)).toEqual({ reply: 'Hi!' });
});

test('a message the safety check answers never reaches the model, so the model finds no topic in it', async () => {
  const reply = vi.fn<ChatProvider['reply']>();
  const { sink: topics, noted } = sink();
  const response = await chat({ name: 'test', reply }, topics).reply(student, {
    ...request,
    lang: 'he',
    message: 'אני לא רוצה לחיות',
  });
  expect(response.safety).toBe('selfHarm');
  expect(reply).not.toHaveBeenCalled();
  expect(noted).toEqual([]);
});

test('the fake provider stands in for the model with the shared word list', async () => {
  const { sink: topics, noted } = sink();
  const service = chat(new FakeChatProvider(), topics, true);
  const response = await service.reply(student, {
    ...request,
    message: 'someone I don’t know wants to meet me',
  });
  expect(response.reply).toBe(FAKE_REPLIES.en);
  expect(response.debug?.topics).toEqual(['strangers']);
  expect(noted).toEqual([{ viewer: student, topics: ['strangers'] }]);
  expect((await service.reply(student, request)).debug?.topics).toEqual([]);
});
