/* What the truth lens showed on a message of the old content: the phrases its patterns matched, marked, and the signs
   found, in the order of the text. As lens-scan.ts did before the lens read only the message's own data. For the
   converter and its test only; goes with them */
import type { KingdomMessage, WarningSign } from './kingdom-types.ts';

export interface OldMark {
  sign: string;
  words: string;
  start: number;
  end: number;
}

export interface OldLens {
  /** The marked phrases, in order, none inside another */
  marked: OldMark[];
  /** The signs shown: the impersonation first (a red flag whose account pretends), then those of the phrases */
  signs: string[];
}

export function oldLens(
  message: KingdomMessage,
  { warningSigns, impersonationSign }: { warningSigns: readonly WarningSign[]; impersonationSign: string },
): OldLens {
  const all = warningSigns.flatMap(({ sign, pattern }) =>
    [...message.text.matchAll(new RegExp(pattern, 'g'))]
      .filter((match) => match[0] !== '')
      .map((match) => ({ start: match.index, end: match.index + match[0].length, sign, words: match[0] })),
  );
  all.sort((a, b) => a.start - b.start);
  const marked: OldMark[] = [];
  for (const match of all) {
    const last = marked.at(-1);
    if (!last || match.start >= last.end) marked.push(match);
  }
  const pretends = message.realSender && message.flag ? [impersonationSign] : [];
  return {
    marked,
    signs: [...new Set([...pretends, ...marked.map(({ sign }) => sign)])],
  };
}
