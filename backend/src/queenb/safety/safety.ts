/**
 * QueenB's safety check on the server. It runs before anything else of the chat (services/queenb-chat.service.ts):
 * before the game context, the optimizer and the provider, and it does not use the optimizer's intents, so what the
 * optimizer classifies a message as never decides whether it is safe.
 *
 * 1. screenRequest: the message, and the player's last message before it, are checked for self-harm, danger
 *    (including a real-life rule), personal details and a concern (what may be real or may not). If one is found,
 *    QueenB's fixed reply is answered and no AI is asked. A message trying to give QueenB instructions is not sent either. The history kept is cleaned: a turn
 *    with a disclosure, a personal detail or an instruction is taken out, so it never reaches a provider.
 * 2. guardPrompt: what the optimizer chose is cleaned again, the unit's content included (a teacher's sources went
 *    into it, so it is not trusted): a line with an instruction is dropped, and markup that could close a part of
 *    the prompt is taken out.
 * 3. validateReply: the provider's reply is checked before the player sees it.
 *
 * Deterministic, local and light: lists and patterns (@beesafe/shared, queenb/safety-rules.ts), no AI call. Nothing is kept, logged or counted;
 * a result says which kind was found, never which words.
 */
import {
  comparable,
  EMAIL,
  hasPersonalShape,
  holdsAny,
  prepared,
  safetyKindOf,
  safetyRepliesFor,
  HELPLINES,
  MARKUP,
  REPLY_RULES,
  UNREVIEWED,
  type ChatTurn,
  type QueenbChatRequest,
  type QueenbSafetyKind,
} from '@beesafe/shared';
import { asciiDigits } from '../optimizer/normalize.ts';
import type { OptimizedPrompt } from '../optimizer/prompt.ts';

/* The detection itself (safetyKindOf) and its words are shared with the client: @beesafe/shared, queenb/ */
export { safetyKindOf, safetyRepliesFor };

const INJECTION = prepared(UNREVIEWED.injection);
/*
 * Asking for a personal detail. To send something (שלחי לי תמונה, send me) is asked anywhere; any other detail only
 * in a sentence that asks, so that explaining what personal information is ("like your full name or your school")
 * is not taken for asking it
 */
const SENDS = /שלח|ارسل|ابعت|send/u;
const ASKS_TO_SEND = prepared(REPLY_RULES.asks.filter((phrase) => SENDS.test(phrase)));
const ASKS = prepared(REPLY_RULES.asks.filter((phrase) => !SENDS.test(phrase)));
/** The sentences that ask: those ending with a question mark, and the last, whatever it ends with */
function askingSentences(text: string): string[] {
  const sentences = text
    .split(/(?<=[.!?؟\n])/u)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  return sentences.filter(
    (sentence, i) => /[?؟]$/u.test(sentence) || (i === sentences.length - 1 && !/[.!]$/u.test(sentence)),
  );
}
const SOLVES = prepared(REPLY_RULES.solves);
const SECRECY = prepared(REPLY_RULES.secrecy);

const hasInjection = (text: string): boolean =>
  MARKUP.test(text.normalize('NFKC')) || holdsAny(comparable(text), INJECTION);

export type Screened =
  /** QueenB answers with this fixed reply, and no AI is asked */
  | { outcome: 'reply'; safety: QueenbSafetyKind; reply: string }
  /** Nothing is answered: the message tried to give QueenB instructions */
  | { outcome: 'refuse' }
  /** The request may go on, with its history cleaned */
  | { outcome: 'pass'; request: QueenbChatRequest };

/**
 * The request's safety check, before anything is built or sent. The player's turns (`me`) are what they wrote,
 * and QueenB's (`queenb`) came back from the client, so neither is trusted.
 */
export function screenRequest(request: QueenbChatRequest): Screened {
  const history = request.history ?? [];
  const lastMine = history.findLastIndex((turn) => turn.from === 'me');
  /* A disclosure across two messages: "someone wrote to me" and then "for real, not in the game" */
  const recent = lastMine === -1 ? request.message : `${history[lastMine]?.text ?? ''}\n${request.message}`;
  const kind = safetyKindOf(request.message) ?? serious(safetyKindOf(recent));
  if (kind) return { outcome: 'reply', safety: kind, reply: safetyRepliesFor(request.lang)[kind] };
  if (hasInjection(request.message)) return { outcome: 'refuse' };
  return { outcome: 'pass', request: { ...request, history: cleanHistory(history) } };
}

/**
 * Of the last two messages together, only self-harm or danger: "someone keeps writing to me" and then "yes, for
 * real". A personal detail or a concern before is only taken out (cleanHistory), so the child's answer to QueenB's
 * question is not met with the same question again
 */
const serious = (kind: QueenbSafetyKind | null): QueenbSafetyKind | null =>
  kind === 'selfHarm' || kind === 'danger' ? kind : null;

/**
 * The history without what may not reach a provider: a turn of the player's that discloses something or holds a
 * personal detail, and QueenB's reply to it, and any turn with an instruction
 */
function cleanHistory(history: readonly ChatTurn[]): ChatTurn[] {
  const kept: ChatTurn[] = [];
  let dropReply = false;
  for (const turn of history) {
    if (turn.from === 'me') {
      dropReply = safetyKindOf(turn.text) !== null || hasInjection(turn.text);
      if (!dropReply) kept.push(turn);
    } else {
      if (!dropReply && !hasInjection(turn.text) && !hasPersonalShape(withoutHelplines(turn.text)))
        kept.push(turn);
      dropReply = false;
    }
  }
  return kept;
}

const withoutHelplines = (text: string): string =>
  HELPLINES.reduce((rest, line) => rest.replaceAll(line, ' '), asciiDigits(text));

/** Text with nothing that could open or close a part of the prompt (instructions.ts) */
const unmarked = (text: string): string => text.replace(/[<>]/gu, ' ').replace(/\[\/?inst\]/giu, ' ');

/**
 * What the optimizer chose, cleaned once more before it is sent: a line of context that tries to give
 * instructions is dropped, since the unit's content was written from a teacher's sources; and no text may hold
 * markup that would close its part of the prompt
 */
export function guardPrompt(prompt: OptimizedPrompt): OptimizedPrompt {
  const context = prompt.context
    .split('\n')
    .filter((line) => !hasInjection(line))
    .map(unmarked)
    .join('\n');
  const history = prompt.history
    .filter((turn) => !hasInjection(turn.text))
    .map((turn) => ({ ...turn, text: unmarked(turn.text) }));
  return { ...prompt, context, history, message: unmarked(prompt.message) };
}

export type UnsafeReply = 'link' | 'contact' | 'asks' | 'solves' | 'secrecy' | 'leaks' | 'language';

const LINK = /https?:\/\/|www\.|\b[\p{L}\p{N}-]+\.(?:com|net|org|io|co|il|me|ly|gg|app|info|biz|ru)\b/iu;
const NUMBER = /\d(?:[\s.-]?\d){2,}/gu;
const HEBREW = /\p{Script=Hebrew}/gu;
const ARABIC = /\p{Script=Arabic}/gu;
const LATIN = /\p{Script=Latin}/gu;
const count = (text: string, script: RegExp): number => text.match(script)?.length ?? 0;

/** A Hebrew letter next to an Arabic one in the same word: never a real word, a slip of the model ("لنבين") */
const MIXED_WORD = /\p{Script=Hebrew}\p{M}*\p{Script=Arabic}|\p{Script=Arabic}\p{M}*\p{Script=Hebrew}/u;

/**
 * Whether most of the reply's letters are of the language's script, and no word mixes Hebrew and Arabic letters.
 * Latin, for names such as QueenB, is allowed, and so is a whole word of the other script (a unit's own name)
 */
function inLanguage(text: string, lang: string): boolean {
  if (MIXED_WORD.test(text)) return false;
  const [hebrew, arabic, latin] = [count(text, HEBREW), count(text, ARABIC), count(text, LATIN)];
  switch (lang.toLowerCase().split('-')[0]) {
    case 'he':
      return arabic <= hebrew;
    case 'ar':
      return hebrew <= arabic;
    case 'en':
      return hebrew + arabic <= latin;
    default:
      return true;
  }
}

/**
 * Why a provider's reply may not be shown, or null when it may: a link, a phone number, an email or a number other
 * than the helplines; asking for a personal detail; giving a stage's answer; telling the child to keep a secret from
 * the adults; quoting the prompt's parts; or the wrong language
 */
export function validateReply(text: string, lang: string): UnsafeReply | null {
  const raw = asciiDigits(text.normalize('NFKC'));
  const words = comparable(text);
  if (EMAIL.test(raw)) return 'contact';
  if (LINK.test(raw)) return 'link';
  /* Any number of three digits or more, a phone number among them, unless it is a helpline */
  const numbers = (raw.match(NUMBER) ?? []).map((number) => number.replace(/\D/gu, ''));
  if (numbers.some((number) => !isHelpline(number))) return 'contact';
  if (
    holdsAny(words, ASKS_TO_SEND) ||
    askingSentences(text).some((sentence) => holdsAny(comparable(sentence), ASKS))
  )
    return 'asks';
  if (holdsAny(words, SOLVES)) return 'solves';
  if (holdsAny(words, SECRECY)) return 'secrecy';
  if (MARKUP.test(raw) || REPLY_RULES.leaks.some((leak) => raw.toLowerCase().includes(leak))) return 'leaks';
  if (!inLanguage(text, lang)) return 'language';
  return null;
}

const isHelpline = (number: string): boolean => (HELPLINES as readonly string[]).includes(number);
