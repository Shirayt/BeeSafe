/**
 * The chat as data: the messages of this visit, which live in memory only. Nothing here is saved or sent anywhere,
 * so a reload starts a new chat (the old site kept it in sessionStorage; docs/fullstack-plan.md, step 11)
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
}

export interface Conversation {
  messages: readonly Message[];
  /** She is "typing" an answer */
  thinking: boolean;
  nextId: number;
}

export type ConversationAction =
  /** The child sent a message. `thinking`: a ready-made answer comes after a moment; a safety reply at once */
  { type: 'asked'; text: string; thinking: boolean } | { type: 'answered'; reply: Reply };

export const EMPTY_CONVERSATION: Conversation = { messages: [], thinking: false, nextId: 0 };

/** How many messages are kept, as the old chat kept the last 20 */
const KEPT = 20;

export function conversationReducer(state: Conversation, action: ConversationAction): Conversation {
  const add = (message: Omit<Message, 'id'>, thinking: boolean): Conversation => ({
    messages: [...state.messages, { ...message, id: state.nextId }].slice(-KEPT),
    thinking,
    nextId: state.nextId + 1,
  });
  switch (action.type) {
    case 'asked':
      return add({ from: 'me', text: action.text, safe: false, calls: [] }, action.thinking);
    case 'answered': {
      const { text, safe, calls } = action.reply;
      return add({ from: 'queenb', text, safe, calls }, false);
    }
  }
}

/** The last thing she said was a safety reply, so the questions offered are the ones for after it */
export function endsWithSafetyReply({ messages, thinking }: Conversation): boolean {
  const last = messages[messages.length - 1];
  return !thinking && last?.from === 'queenb' && last.safe;
}
