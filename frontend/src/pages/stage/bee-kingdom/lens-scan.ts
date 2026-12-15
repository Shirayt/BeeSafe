/* What the truth lens shows on a message (scanMessage and scan in stage-2.js): the words that are warning signs,
   marked, and the signs found. The old page built HTML; here the text comes in parts, for React to render */
import type { KingdomMessage, WarningSign } from '../../../content/types.ts';

/** A piece of the message's text, marked when it shows a warning sign */
export interface TextPart {
  text: string;
  marked: boolean;
}

export interface LensScan {
  parts: TextPart[];
  /** The signs found, each once; none = the scanner found nothing (which does not make the message safe) */
  signs: string[];
}

interface SignPattern {
  sign: string;
  pattern: RegExp;
}

interface Match {
  start: number;
  end: number;
  sign: string;
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Every place a pattern matches; the first of those that overlap wins, as on the old page */
function matchesIn(text: string, patterns: readonly SignPattern[]): Match[] {
  const all = patterns.flatMap(({ sign, pattern }) =>
    [...text.matchAll(new RegExp(pattern, 'g'))]
      .filter((match) => match[0] !== '')
      .map((match) => ({ start: match.index, end: match.index + match[0].length, sign })),
  );
  all.sort((a, b) => a.start - b.start);
  const kept: Match[] = [];
  for (const match of all) {
    const last = kept.at(-1);
    if (!last || match.start >= last.end) kept.push(match);
  }
  return kept;
}

/** `text` in parts, the matches marked, and the signs: those of `extra` first, then those that matched */
export function scanText(
  text: string,
  patterns: readonly SignPattern[],
  extra: readonly string[] = [],
): LensScan {
  const matches = matchesIn(text, patterns);
  const parts: TextPart[] = [];
  let from = 0;
  for (const { start, end } of matches) {
    if (start > from) parts.push({ text: text.slice(from, start), marked: false });
    parts.push({ text: text.slice(start, end), marked: true });
    from = end;
  }
  if (from < text.length || !parts.length) parts.push({ text: text.slice(from), marked: false });
  return { parts, signs: [...new Set([...extra, ...matches.map((match) => match.sign)])] };
}

/**
 * The lens on a creature's message. The content's messages are scanned for the content's warning signs; a unit's
 * own messages (`ownMessages`) show their own sign, and mark their own `words`. A red flag whose account pretends
 * to be someone else also shows `impersonationSign`
 */
export function scanMessage(
  message: KingdomMessage,
  {
    warningSigns,
    impersonationSign,
    ownMessages,
  }: {
    warningSigns: readonly WarningSign[];
    impersonationSign: string;
    ownMessages: boolean;
  },
): LensScan {
  const pretends = message.realSender && message.flag ? [impersonationSign] : [];
  if (!ownMessages) return scanText(message.text, warningSigns, pretends);
  const { sign, words, flag } = message;
  const patterns = flag && words ? [{ sign: sign ?? '', pattern: new RegExp(escapeRegExp(words)) }] : [];
  const scan = scanText(message.text, patterns, [...pretends, ...(flag && sign ? [sign] : [])]);
  /* A red flag without a sign has nothing to name; the old page showed an empty one */
  return { ...scan, signs: scan.signs.filter(Boolean) };
}
