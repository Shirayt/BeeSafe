/**
 * The token optimization: from the game context (context/, which holds no answer) and the history, the prompt a
 * provider gets, within a token budget. It only chooses and shortens: every text in it is from the context or the
 * history, so it can make the context smaller but never less safe.
 *
 * 1. classify the message (classify.ts)
 * 2. choose the sections the intents need; a question for the answer gets the hints only
 * 3. score the game's visible texts by the words they share with the message, and keep the best
 * 4. keep the last turns of the history (more for a follow-up), shortened, with personal details taken out
 * 5. drop what matters least until the estimate fits the budget; the place and the message are always kept
 * 6. render it as short labelled lines, not JSON
 */
import type { ChatTurn } from '@beesafe/shared';
import type { GameContext, VisibleStage } from '../context/game-context.ts';
import { classify, contentWords, relevance, type Scope } from './classify.ts';
import type { Intent, KeywordIntent } from './keywords.ts';
import { asciiDigits, forgetMatches } from './normalize.ts';

/** Estimated tokens: context and history together, and the reply */
export interface TokenBudget {
  context: number;
  output: number;
}
export const TOKEN_BUDGET: TokenBudget = { context: 600, output: 350 };

export interface OptimizedPrompt {
  /** The context, as labelled lines */
  context: string;
  /** The turns kept, oldest first, shortened and scrubbed */
  history: ChatTurn[];
  /** The player's message, scrubbed */
  message: string;
  /** What decided the context: the first intent found, `about_item` or `general` */
  intent: Intent;
  followUp: boolean;
  /** Estimated tokens of each part */
  estimate: { context: number; history: number; message: number };
  /** How many lines of context and turns of history the budget took out */
  dropped: number;
}

/* ===== Estimating tokens, without a tokenizer ===== */

/*
 * Per character, on the high side: Hebrew and Arabic letters take more tokens than Latin ones, and both get the
 * same weight, so the budget treats them alike. To be calibrated with the provider's own counts
 */
const WEIGHTS = { rtl: 0.6, latin: 0.3, space: 0.15, other: 0.5 };
const RTL = /[\u0590-\u05ff\u0600-\u06ff\u0750-\u077f\ufb1d-\ufdff\ufe70-\ufeff]/u;
const LATIN = /[A-Za-z0-9]/;

export function estimateTokens(text: string): number {
  let total = 0;
  for (const char of text)
    total += RTL.test(char)
      ? WEIGHTS.rtl
      : LATIN.test(char)
        ? WEIGHTS.latin
        : /\s/.test(char)
          ? WEIGHTS.space
          : WEIGHTS.other;
  return Math.ceil(total);
}

/** What a turn of the history costs beyond its text */
const TURN_OVERHEAD = 3;
const historyTokens = (turns: readonly ChatTurn[]): number =>
  turns.reduce((sum, turn) => sum + estimateTokens(turn.text) + TURN_OVERHEAD, 0);

/* ===== Personal details ===== */

const REMOVED = '[personal detail removed]';
/* An email; a phone or ID number: 7 digits or more, with or without spaces or dashes, in any digits */
const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu;
const LONG_NUMBER = /\+?\d(?:[\s-]?\d){6,}/g;

/** The text without emails and long numbers. The safety check on the client does more; this is a second line */
export const scrub = (text: string): string =>
  asciiDigits(text).replace(EMAIL, REMOVED).replace(LONG_NUMBER, REMOVED);

/* ===== Choosing the context ===== */

type Section = 'unit' | 'progress' | 'how' | 'story' | 'seen' | 'hints' | 'lesson';

/** The intents that choose the context: those of the keywords, or `general` when none is found */
type ContextIntent = KeywordIntent | 'general';

/* What each intent needs. A question for the answer is handled apart: hints only */
const NEEDS: Record<Exclude<ContextIntent, 'answer_seeking'>, readonly Section[]> = {
  stuck: ['how', 'story', 'seen', 'hints'],
  rules: ['how', 'story', 'hints'],
  progress: ['unit', 'progress'],
  app: ['unit'],
  safety_topic: ['unit'],
  /* Nothing understood: a little of everything, so the question can still be answered */
  general: ['unit', 'progress', 'how', 'story', 'seen', 'hints', 'lesson'],
};
const HINTS_FOR_HELP = 2;
const MOST_SEEN = 4;
const QUEENB_TURN = 200;
const LAST_TURNS = { usual: 2, followUp: 4 };

interface Part {
  section: Section | 'place';
  text: string;
  /** Kept before parts with less; Infinity is never dropped */
  priority: number;
}

/** The visible texts of the stage as lines, and the lines about its story */
function visibleLines(visible: VisibleStage | null): { story: string[]; seen: string[] } {
  if (!visible) return { story: [], seen: [] };
  switch (visible.gameId) {
    case 'evidence':
      return { story: [`${visible.case}: ${visible.intro}`], seen: [] };
    case 'sort':
      return { story: [], seen: visible.messages.map(({ from, text }) => `[${from}] ${text}`) };
    case 'time-machine':
      return {
        story: [[visible.chatName, visible.groupName].filter(Boolean).join(' · '), visible.plea ?? ''].filter(
          Boolean,
        ),
        seen: visible.texts,
      };
    case 'swarm':
      return { story: [`${visible.friend}: ${visible.scenario}`], seen: visible.texts };
  }
}

function placeLine({ place, stage, unit }: GameContext): string {
  if (place !== 'stage' || !stage) return `PLACE: ${place}${unit ? ` · unit: ${unit.title}` : ''}`;
  return `PLACE: stage ${String(stage.n)}/4 · ${stage.name} (${stage.game}) · goal: ${stage.goal}${stage.done ? ' · done' : ''}`;
}

const needsOf = (intent: ContextIntent): readonly Section[] =>
  intent === 'answer_seeking' ? ['hints'] : NEEDS[intent];

function contextParts(context: GameContext, intents: readonly ContextIntent[], message: string): Part[] {
  const { unit, stage } = context;
  const primary = intents[0] ?? 'general';
  const answerSeeking = intents.includes('answer_seeking');
  /* A question for the answer gets the hints only, whatever else it asks */
  const wanted = new Set<Section>(answerSeeking ? needsOf('answer_seeking') : intents.flatMap(needsOf));
  /* What the first intent needs is kept before what the others add */
  const core = new Set<Section>(needsOf(primary));
  const priority = (section: Section, base = 50) => (core.has(section) ? base + 30 : base);
  const parts: Part[] = [{ section: 'place', text: placeLine(context), priority: Infinity }];
  /* A text of the game the message names is wanted by any intent, but a question for the answer */
  if (!answerSeeking) wanted.add('seen');
  const add = (section: Section, text: string, base?: number) => {
    if (wanted.has(section) && text.trim()) parts.push({ section, text, priority: priority(section, base) });
  };

  if (unit) {
    add('unit', `UNIT: ${unit.title}${unit.summary ? ` · ${unit.summary}` : ''}`, 40);
    const done = unit.stages.filter((each) => each.done);
    const next = unit.stages.find((each) => !each.done);
    add(
      'progress',
      `PROGRESS: done ${done.length ? done.map(({ n }) => String(n)).join(', ') : 'none'} of 4${next ? ` · next: ${String(next.n)} ${next.name}` : ''}`,
      45,
    );
  }
  if (!stage) return parts;

  stage.instructions.forEach((line, i) => {
    add('how', `HOW: ${line}`, 55 - i);
  });
  const { story, seen } = visibleLines(stage.visible);
  for (const line of story) add('story', `STORY: ${line}`, 52);
  /* Only the texts the message names, best first: the rest is left out, not cut at random */
  const messageWords = contentWords(message);
  seen
    .map((text, i) => ({ text, i, score: relevance(messageWords, text) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .slice(0, MOST_SEEN)
    .forEach(({ text }, rank) => {
      add('seen', `SEEN: ${text}`, 48 - rank);
    });
  const hintCount = primary === 'stuck' || answerSeeking ? HINTS_FOR_HELP : 1;
  stage.hints.slice(0, hintCount).forEach((hint, i) => {
    add('hints', `HINT: ${hint}`, 60 - i * 5);
  });
  if (stage.lesson) add('lesson', `LESSON: ${stage.lesson}`, 20);
  return parts;
}

/** What the classifier is told of where the message is asked */
function scopeOf({ place, stage }: GameContext): Scope {
  const { seen } = visibleLines(stage?.visible ?? null);
  return {
    inStage: place === 'stage' && stage !== null,
    atCloset: place === 'closet',
    items: seen,
    gameText: stage ? [...stage.instructions, ...stage.hints] : [],
  };
}

/* ===== The history ===== */

/** The last turns: two, or four for a follow-up, from the player's message it follows at least */
function historyParts(
  history: readonly ChatTurn[],
  followUp: boolean,
  anchor: number | undefined,
): (ChatTurn & { priority: number })[] {
  const last = history.length - (followUp ? LAST_TURNS.followUp : LAST_TURNS.usual);
  const kept: ChatTurn[] = [];
  for (const turn of history.slice(Math.max(0, Math.min(last, anchor ?? last)))) {
    const text = scrub(turn.from === 'queenb' ? cut(turn.text, QUEENB_TURN) : turn.text).trim();
    if (text && kept.at(-1)?.text !== text) kept.push({ from: turn.from, text });
  }
  /* The newest first: the player's last message, then QueenB's reply to it, then older ones. A turn's age is how
     many messages the player wrote after it */
  return kept.map((turn, i) => {
    const age = kept.slice(i + 1).filter((later) => later.from === 'me').length;
    return { ...turn, priority: (turn.from === 'me' ? 90 : 70) - age * 25 };
  });
}

const cut = (text: string, max: number): string => {
  const chars = Array.from(text.trim());
  return chars.length > max ? `${chars.slice(0, max - 1).join('')}…` : text.trim();
};

/* ===== The prompt ===== */

const SECTION_ORDER: readonly Part['section'][] = [
  'place',
  'unit',
  'progress',
  'how',
  'story',
  'seen',
  'hints',
  'lesson',
];

const render = (parts: readonly Part[]): string =>
  [...parts]
    .sort((a, b) => SECTION_ORDER.indexOf(a.section) - SECTION_ORDER.indexOf(b.section))
    .map(({ text }) => text)
    .join('\n');

export function optimizePrompt(
  input: { message: string; history: readonly ChatTurn[]; context: GameContext },
  budget: number = TOKEN_BUDGET.context,
): OptimizedPrompt {
  try {
    return optimize(input, budget);
  } finally {
    forgetMatches();
  }
}

function optimize(
  { message, history, context }: { message: string; history: readonly ChatTurn[]; context: GameContext },
  budget: number,
): OptimizedPrompt {
  const { intents: found, followUp, anchor } = classify(message, history, scopeOf(context));
  const scrubbedMessage = scrub(message).trim();
  let parts = contextParts(context, found.length ? found : ['general'], scrubbedMessage);
  /* Nothing understood, but it names something the game shows: it is about that. The context stays the general
     one, since knowing the item is not knowing the question */
  const intent: Intent =
    found[0] ?? (parts.some((part) => part.section === 'seen') ? 'about_item' : 'general');
  let turns = historyParts(history, followUp, anchor);

  /* Drop the least important until it fits; the place, never */
  const cost = () => estimateTokens(render(parts)) + historyTokens(turns);
  const before = parts.length + turns.length;
  while (cost() > budget) {
    const lowestPart = parts.reduce((low, part) => (part.priority < low.priority ? part : low));
    const lowestTurn = turns.reduce<(typeof turns)[number] | undefined>(
      (low, turn) => (!low || turn.priority < low.priority ? turn : low),
      undefined,
    );
    if (lowestTurn && lowestTurn.priority <= lowestPart.priority)
      turns = turns.filter((turn) => turn !== lowestTurn);
    else if (Number.isFinite(lowestPart.priority)) parts = parts.filter((part) => part !== lowestPart);
    else break;
  }

  const rendered = render(parts);
  const kept = turns.map(({ from, text }) => ({ from, text }));
  return {
    context: rendered,
    history: kept,
    message: scrubbedMessage,
    intent,
    followUp,
    dropped: before - parts.length - turns.length,
    estimate: {
      context: estimateTokens(rendered),
      history: historyTokens(kept),
      message: estimateTokens(scrubbedMessage),
    },
  };
}
