/**
 * The chat as data: the messages of this visit, which live in memory only. Nothing here is saved, so a reload
 * starts a new chat. Only a question she has no ready answer to is sent, with the last turns that may go with it
 * (`shared`), to the chat on the server (server-chat.ts), when it is on
 */
import type { Call, Reply } from './answers.ts';

export interface Message {
  /** Never reused, so a message keeps its place in the list */
  id: number;
  from: 'me' | 'queenb';
  text: string;
  /** A safety reply about being hurt or afraid */
  safe: boolean;
  calls: readonly Call[];
  /**
   * Whether it may be sent as history with a later question. Not a message a safety reply answered, nor that reply:
   * what a child disclosed stays here
   */
  shared: boolean;
}

export interface Conversation {
  messages: readonly Message[];
  /** She is "typing" an answer */
  thinking: boolean;
  nextId: number;
}

export type ConversationAction =
  /**
   * The child sent a message. `thinking`: a ready-made answer comes after a moment, the server's when it comes; a
   * safety reply at once
   */
  { type: 'asked'; text: string; thinking: boolean } | { type: 'answered'; reply: Reply };

export const EMPTY_CONVERSATION: Conversation = { messages: [], thinking: false, nextId: 0 };

/** How many messages are kept: the last ones */
const KEPT = 20;

export function conversationReducer(state: Conversation, action: ConversationAction): Conversation {
  const add = (message: Omit<Message, 'id'>, thinking: boolean): Conversation => ({
    messages: [...state.messages, { ...message, id: state.nextId }].slice(-KEPT),
    thinking,
    nextId: state.nextId + 1,
  });
  switch (action.type) {
    case 'asked':
      return add({ from: 'me', text: action.text, safe: false, calls: [], shared: true }, action.thinking);
    case 'answered': {
      const { text, safe, calls, source } = action.reply;
      /* Her question after a concern is not sent; the message it answered is, once, with the child's answer, so
         the server can tell "yes, for real" from "no, in the game" */
      const answered = add(
        { from: 'queenb', text, safe, calls, shared: source !== 'safety' && source !== 'concern' },
        false,
      );
      if (source !== 'safety') return answered;
      /* A safety reply, hers or the server's: the message it answered is not sent again either */
      const asked = answered.messages.findLastIndex((message) => message.from === 'me');
      return {
        ...answered,
        messages: answered.messages.map((message, i) =>
          i === asked ? { ...message, shared: false } : message,
        ),
      };
    }
  }
}

/** The last thing she said was a safety reply, so the questions offered are the ones for after it */
export function endsWithSafetyReply({ messages, thinking }: Conversation): boolean {
  const last = messages[messages.length - 1];
  return !thinking && last?.from === 'queenb' && last.safe;
}
