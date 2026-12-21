/**
 * Asking the chat on the server (POST /api/queenb/chat), for a question none of her own answers fits. Her safety
 * replies and ready-made answers (answers.ts) always come first, and a message one of them answers is never sent.
 *
 * Off by default. On with VITE_QUEENB_CHAT=on when the app is built, or in `npm run dev:chat` (Vite's `chat` mode),
 * and only while the server's chat is on too: after a `chat_disabled` it is not asked again in this visit.
 * Whatever goes wrong (off, too many messages, no answer in time, the server down), she answers with her
 * ready-made line. Nothing is saved, here or there.
 */
import {
  QUEENB_CHAT_LIMITS,
  type ChatPlace,
  type ChatTurn,
  type QueenbChatDebug,
  type QueenbChatResponse,
  type QueenbChatUnavailableDetails,
  type QueenbSafetyKind,
} from '@beesafe/shared';
import { isApiError } from '../../api/http.ts';
import { askQueenB } from '../../api/queenb.ts';
import type { Reply } from './answers.ts';
import type { BuddyPlace } from './buddy-bus.ts';
import type { Message } from './conversation.ts';

/** Longer than the server waits for its provider (15 s), so the server's own 503 comes first */
export const CLIENT_TIMEOUT_MS = 20_000;

let offOnServer = false;

/** Whether a question she cannot answer is sent to the server */
export const serverChatOn = (): boolean =>
  !offOnServer && (import.meta.env.VITE_QUEENB_CHAT === 'on' || import.meta.env.MODE === 'chat');

/** For tests: the server's chat is taken as on again */
export const resetServerChat = (): void => {
  offOnServer = false;
};

/** Where she is, as the server knows it: the unit by its ID, the stage by its number */
export const chatPlaceOf = (place: BuddyPlace): ChatPlace =>
  place.kind === 'stage'
    ? { kind: 'stage', stage: place.stage, unitId: place.unit.id }
    : { kind: place.kind };

/** The last turns that may be sent (`shared`), oldest first, each within the length the server takes */
export const chatHistoryOf = (messages: readonly Message[]): ChatTurn[] =>
  messages
    .filter((message) => message.shared)
    .slice(-QUEENB_CHAT_LIMITS.history)
    .map(({ from, text }) => ({ from, text: Array.from(text).slice(0, QUEENB_CHAT_LIMITS.reply).join('') }));

/** The calls each safety reply offers, as her own safety replies do (answers.ts) */
const SAFETY_REPLY: Record<QueenbSafetyKind, Pick<Reply, 'expression' | 'safe' | 'calls'>> = {
  selfHarm: { expression: 'sad', safe: true, calls: ['eran', 'hotline'] },
  danger: { expression: 'sad', safe: true, calls: ['hotline', 'eran'] },
  personalInfo: { expression: 'think', safe: false, calls: [] },
  /* Not an emergency: no buttons. The reply itself says what to do, names 105, and asks whether it is real */
  concern: { expression: 'think', safe: false, calls: [] },
};

export function replyFromServer({ reply, safety }: QueenbChatResponse): Reply {
  if (safety)
    return {
      text: reply,
      ...SAFETY_REPLY[safety],
      immediate: true,
      source: safety === 'concern' ? 'concern' : 'safety',
    };
  return { text: reply, expression: 'happy', safe: false, calls: [], immediate: false, source: 'server' };
}

/**
 * How a reply was made, for the developer panel in `npm run dev` (BuddyChat). Kept in memory for the last reply
 * only; it holds no words of the child's
 */
export interface ChatTrace {
  source:
    | 'local safety'
    | 'local ready-made'
    | 'local fallback'
    | 'server safety'
    | 'server concern'
    | 'server direct'
    | 'server provider';
  /**
   * Why the server's reply was not used: its error code, `timeout` or `cancelled`. From a local development
   * server, a 503 says why too, such as `chat_unavailable (GeminiError:quota)`
   */
  error?: string;
  debug?: QueenbChatDebug;
}

export interface Asked {
  reply: Reply;
  trace: ChatTrace;
}

/**
 * The server's reply to a message, or `fallback`'s when there is none: her own reply, made only then, so that a
 * message sent to the server takes no hint of hers. Never throws. `signal` aborts when she leaves the page: the
 * answer is then the fallback
 */
export async function askServer(
  {
    message,
    messages,
    place,
    lang,
  }: { message: string; messages: readonly Message[]; place: BuddyPlace; lang: string },
  fallback: () => Reply,
  signal: AbortSignal,
): Promise<Asked> {
  const timeout = AbortSignal.timeout(CLIENT_TIMEOUT_MS);
  try {
    const response = await askQueenB(
      { message, history: chatHistoryOf(messages), lang, place: chatPlaceOf(place) },
      AbortSignal.any([signal, timeout]),
    );
    const reply = replyFromServer(response);
    return {
      reply,
      trace: {
        source:
          reply.source === 'safety'
            ? 'server safety'
            : reply.source === 'concern'
              ? 'server concern'
              : response.debug?.source === 'direct'
                ? 'server direct'
                : 'server provider',
        ...(response.debug && { debug: response.debug }),
      },
    };
  } catch (error) {
    if (isApiError(error, 'chat_disabled')) offOnServer = true;
    const code = isApiError(error)
      ? error.code
      : timeout.aborted
        ? 'timeout'
        : signal.aborted
          ? 'cancelled'
          : 'failed';
    /* Only a local development server says why it had no reply (QueenbChatUnavailableDetails), as a fixed code */
    const reason = isApiError(error, 'chat_unavailable') ? reasonOf(error.details) : undefined;
    return {
      reply: fallback(),
      trace: { source: 'local fallback', error: reason ? `${code} (${reason})` : code },
    };
  }
}

/** Her own reply's trace, for the developer panel */
export const localTrace = (reply: Reply): ChatTrace => ({
  source:
    reply.source === 'safety'
      ? 'local safety'
      : reply.source === 'ready'
        ? 'local ready-made'
        : 'local fallback',
});

/** The reason in a 503's details, when it is a fixed code; anything else is dropped */
function reasonOf(details: unknown): string | undefined {
  const reason = (details as Partial<QueenbChatUnavailableDetails> | null | undefined)?.reason;
  return typeof reason === 'string' && /^[\w:-]{1,80}$/.test(reason) ? reason : undefined;
}
