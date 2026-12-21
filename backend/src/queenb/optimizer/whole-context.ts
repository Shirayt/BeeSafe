/**
 * The prompt of the `whole` strategy: the same concise game context for every message, and Gemini decides whether it
 * is relevant. Nothing is chosen by what the message seems to ask, so a question the keyword lists do not know is
 * never sent the wrong context: where the student is, the stage, its goal, how it is played, what it shows, the
 * hints (for a student who asks for help) and the progress, with the conversation so far.
 *
 * It never holds a stage's answer: the game context holds none (context/, FIELD_VISIBILITY in @beesafe/shared), and
 * the hints are written not to give it. Personal details are scrubbed from the message and the history, as in the
 * classified strategy (prompt.ts), and the budget is a ceiling: what matters least goes first, the place never.
 */
import type { ChatTurn } from '@beesafe/shared';
import type { GameContext } from '../context/game-context.ts';
import {
  cut,
  estimateTokens,
  historyTokens,
  placeLine,
  scrub,
  visibleLines,
  type OptimizedPrompt,
} from './prompt.ts';

/** Estimated tokens for the context and the history together: a ceiling, rarely reached */
export const WHOLE_BUDGET = 1400;
/** The texts the stage shows, at most, and how long each may be */
const MOST_SEEN = 8;
const SEEN_LENGTH = 160;
/** Her earlier replies, shortened to this many characters (a reply is 600 at most) */
const QUEENB_TURN = 400;

interface Line {
  text: string;
  /** Kept before lines with less; Infinity is never dropped */
  priority: number;
}

/** The game context as short labelled lines, each with how much it matters */
export function wholeContextLines(context: GameContext): Line[] {
  const { unit, stage } = context;
  const lines: Line[] = [{ text: placeLine(context), priority: Infinity }];
  if (unit) {
    lines.push({ text: `UNIT: ${unit.title}${unit.summary ? ` · ${unit.summary}` : ''}`, priority: 90 });
    const done = unit.stages.filter((each) => each.done);
    const next = unit.stages.find((each) => !each.done);
    lines.push({
      text: `PROGRESS: done ${done.length ? done.map(({ n }) => String(n)).join(', ') : 'none'} of 4${next ? ` · next: ${String(next.n)} ${next.name} (${next.goal})` : ''}`,
      priority: 60,
    });
  }
  if (!stage) {
    /* On the map: what each stage's game is, so a question about one is answered from the game itself */
    unit?.stages.forEach(({ n, about }) => {
      if (about) lines.push({ text: `GAME ${String(n)}: ${about}`, priority: 55 - n });
    });
    return lines;
  }
  /* How the game really works: before its instructions, since they say less */
  stage.facts.forEach((line, i) => {
    lines.push({ text: `GAME: ${line}`, priority: 89 - i * 0.5 });
  });
  stage.instructions.forEach((line, i) => {
    lines.push({ text: `HOW: ${line}`, priority: 85 - i });
  });
  const { story, seen } = visibleLines(stage.visible);
  for (const line of story) lines.push({ text: `STORY: ${line}`, priority: 75 });
  seen.slice(0, MOST_SEEN).forEach((text, i) => {
    lines.push({ text: `SEEN: ${cut(text, SEEN_LENGTH)}`, priority: 50 - i });
  });
  stage.hints.slice(0, 2).forEach((hint, i) => {
    lines.push({ text: `HINT: ${hint}`, priority: 80 - i * 15 });
  });
  if (stage.lesson) lines.push({ text: `LESSON: ${stage.lesson}`, priority: 30 });
  return lines;
}

/** Every turn the client sent (QUEENB_CHAT_LIMITS.history at most), the newest first to stay */
function historyLines(history: readonly ChatTurn[]): (ChatTurn & { priority: number })[] {
  const kept: ChatTurn[] = [];
  for (const turn of history) {
    const text = scrub(turn.from === 'queenb' ? cut(turn.text, QUEENB_TURN) : turn.text).trim();
    if (text && kept.at(-1)?.text !== text) kept.push({ from: turn.from, text });
  }
  /* The last exchange is worth more than anything but the place; older ones less than the stage's own lines */
  return kept.map((turn, i) => ({ ...turn, priority: 95 - (kept.length - 1 - i) * 12 }));
}

export function wholeContextPrompt(
  { message, history, context }: { message: string; history: readonly ChatTurn[]; context: GameContext },
  budget: number = WHOLE_BUDGET,
): OptimizedPrompt {
  let lines = wholeContextLines(context);
  let turns = historyLines(history);
  const render = () => lines.map(({ text }) => text).join('\n');
  const cost = () => estimateTokens(render()) + historyTokens(turns);
  const before = lines.length + turns.length;
  while (cost() > budget) {
    const lowestLine = lines.reduce((low, line) => (line.priority < low.priority ? line : low));
    const lowestTurn = turns.reduce<(typeof turns)[number] | undefined>(
      (low, turn) => (!low || turn.priority < low.priority ? turn : low),
      undefined,
    );
    if (lowestTurn && lowestTurn.priority <= lowestLine.priority)
      turns = turns.filter((turn) => turn !== lowestTurn);
    else if (Number.isFinite(lowestLine.priority)) lines = lines.filter((line) => line !== lowestLine);
    else break;
  }
  const rendered = render();
  const kept = turns.map(({ from, text }) => ({ from, text }));
  const scrubbed = scrub(message).trim();
  return {
    context: rendered,
    history: kept,
    message: scrubbed,
    /* Nothing was classified: Gemini decides what the message asks */
    intent: 'general',
    mode: 'general',
    strategy: 'whole',
    followUp: false,
    dropped: before - lines.length - turns.length,
    estimate: {
      context: estimateTokens(rendered),
      history: historyTokens(kept),
      message: estimateTokens(scrubbed),
    },
  };
}
