import type { ChatInput, ChatProvider, ChatReply } from './chat-provider.ts';

/** The fake's replies, by language. Any other language gets the Hebrew one, the app's default */
export const FAKE_REPLIES = {
  he: 'זו תשובת ניסיון של QueenB.',
  ar: 'هذا رد تجريبي من QueenB.',
  en: 'This is a test reply from QueenB.',
} as const;

const isFakeLang = (lang: string): lang is keyof typeof FAKE_REPLIES => Object.hasOwn(FAKE_REPLIES, lang);

/**
 * A provider that calls no service: it answers every message with the same line, in the message's language. The
 * default until a real provider is added, so the chat can be built and tested without an API key or a cost
 */
export class FakeChatProvider implements ChatProvider {
  readonly name = 'fake';

  reply(input: ChatInput): Promise<ChatReply> {
    /* `he-IL` is answered as `he` */
    const lang = input.lang.split('-')[0] ?? '';
    return Promise.resolve({ text: isFakeLang(lang) ? FAKE_REPLIES[lang] : FAKE_REPLIES.he });
  }
}
