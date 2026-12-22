/**
 * The token optimization: from the game context (context/, which holds no answer) and the history, the prompt a
 * provider gets, within a token budget. It only chooses and shortens: every text in it is from the context or the
 * history, so it can make the context smaller but never less safe.
 *
 * 1. classify the message (classify.ts), and find the reply it needs (reply-mode.ts)
 * 2. choose the sections the mode and the intents need; a question for the answer gets the hints only, a question
 *    about online safety the unit's topic only, a meaning the topic and the texts it names, a concern the place only
 * 3. score the game's visible texts by the words they share with the message, and keep the best
 * 4. keep the last turns of the history (more for a follow-up), shortened, with personal details taken out
 * 5. drop what matters least until the estimate fits the budget; the place and the message are always kept
 * 6. render it as short labelled lines, not JSON
 */
import type { ChatTurn } from '@beesafe/shared';
import type { GameContext, VisibleStage } from '../context/game-context.ts';
import { classify, contentWords, intentsOf, namesAnItem, relevance, type Scope } from './classify.ts';
import type { Intent, KeywordIntent } from './keywords.ts';
import { asciiDigits, forgetMatches } from './normalize.ts';
import { replyModeOf, type ReplyMode } from './reply-mode.ts';

/** Estimated tokens: context and history together, and the reply */
export interface TokenBudget {
  context: number;
  output: number;
  /**
   * The context and history of a message that needs more to be understood (adaptiveBudget): a follow-up, a concern,
   * or a message nothing was understood of. Unset: `context` for every message
   */
  extended?: number;
}
/*
 * Quality before saving: the budget is a ceiling, not a target, and most messages need far less (a question about
 * online safety is sent the unit's topic only). It is there so that a long history or a long stage never makes a
 * call costly, and it is larger when the conversation itself is what the reply depends on
 */
export const TOKEN_BUDGET: TokenBudget = { context: 600, extended: 1000, output: 350 };

/** The context budget of a message: the extended one when what came before is needed to understand it */
export const adaptiveBudget = (budget: TokenBudget, mode: ReplyMode, followUp: boolean): number =>
  followUp || mode === 'personal_concern' || mode === 'general'
    ? Math.max(budget.context, budget.extended ?? budget.context)
    : budget.context;

export interface OptimizedPrompt {
  /** The context, as labelled lines */
  context: string;
  /** The turns kept, oldest first, shortened and scrubbed */
  history: ChatTurn[];
  /** The player's message, scrubbed */
  message: string;
  /** What decided the context: the first intent found, `about_item` or `general` */
  intent: Intent;
  /** What kind of reply the message needs (reply-mode.ts): it chose the context, and chooses her instructions */
  mode: ReplyMode;
  /**
   * How it was made: `classified` (this file: the context the message's intents and mode chose) or `whole`
   * (whole-context.ts: the same concise context for every message). Unset: classified
   */
  strategy?: 'classified' | 'whole';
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
export const historyTokens = (turns: readonly ChatTurn[]): number =>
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
  /* Nothing understood: what the stage is, so the question can still be answered. Not its hints, which would be
     answered with whatever was asked ("open another app"), nor the progress */
  general: ['unit', 'how', 'story', 'seen'],
};
/*
 * Modes whose context is fixed, whatever the intents: the game is not what they ask about. A question about online
 * safety or a meaning gets the unit's topic, to relate to if it helps; a concern only where the student is (the
 * place line), so that QueenB can ask whether it happens in the game
 */
const MODE_NEEDS: Partial<Record<ReplyMode, readonly Section[]>> = {
  safety_knowledge: ['unit'],
  definition: ['unit'],
  personal_concern: [],
};
const HINTS_FOR_HELP = 2;
const MOST_SEEN = 4;
/* Her earlier replies are kept long enough to be understood (a reply is 600 characters at most), and the last two
   exchanges are kept, three for a follow-up: the budget drops the oldest first when there is no room */
const QUEENB_TURN = 320;
const LAST_TURNS = { usual: 4, followUp: 6 };

interface Part {
  section: Section | 'place';
  text: string;
  /** Kept before parts with less; Infinity is never dropped */
  priority: number;
}

/** The visible texts of the stage as lines, and the lines about its story */
export function visibleLines(visible: VisibleStage | null): { story: string[]; seen: string[] } {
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

export function placeLine({ place, stage, unit }: GameContext): string {
  if (place !== 'stage' || !stage) return `PLACE: ${place}${unit ? ` · unit: ${unit.title}` : ''}`;
  return `PLACE: stage ${String(stage.n)}/4 · ${stage.name} (${stage.game}) · goal: ${stage.goal}${stage.done ? ' · done' : ''}`;
}

const needsOf = (intent: ContextIntent): readonly Section[] =>
  intent === 'answer_seeking' ? ['hints'] : NEEDS[intent];

function contextParts(
  context: GameContext,
  intents: readonly ContextIntent[],
  message: string,
  mode: ReplyMode,
): Part[] {
  const { unit, stage } = context;
  const primary = intents[0] ?? 'general';
  const answerSeeking = intents.includes('answer_seeking');
  const fixed = MODE_NEEDS[mode];
  /* A question for the answer gets the hints only, whatever else it asks */
  const wanted = new Set<Section>(
    fixed ?? (answerSeeking ? needsOf('answer_seeking') : intents.flatMap(needsOf)),
  );
  /* What a meaning of the game's own words needs: its guides (מה זה ✋?, מה זה דגל אדום?) */
  if (
    mode === 'definition' &&
    stage &&
    relevance(contentWords(message), [...stage.instructions, ...stage.hints].join(' ')) > 0
  )
    wanted.add('how');
  /* A text of the game named with nothing else understood: what the stage is, and a hint */
  if (mode === 'game_help' && primary === 'general') wanted.add('hints');
  /* What the first intent needs is kept before what the others add */
  const core = new Set<Section>(fixed ?? needsOf(primary));
  const priority = (section: Section, base = 50) => (core.has(section) ? base + 30 : base);
  const parts: Part[] = [{ section: 'place', text: placeLine(context), priority: Infinity }];
  /* A text of the game the message names is wanted by any intent, but a question for the answer, and the modes
     that are not about the game */
  if (!answerSeeking && (!fixed || mode === 'definition')) wanted.add('seen');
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

  /* Not the game's facts (stage.facts): they are for the whole strategy (whole-context.ts), and would take most of
     this budget */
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

export const cut = (text: string, max: number): string => {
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

/**
 * The mode of the message; a follow-up with nothing of its own ("ولماذا؟", "ואם כן?") keeps the mode of the message it
 * follows, so a conversation about a concern or a definition is not answered with the game on its second turn
 */
function modeOf(
  message: string,
  intent: Intent,
  found: readonly KeywordIntent[],
  scope: Scope,
  followed: string | undefined,
): ReplyMode {
  if (followed === undefined) return replyModeOf(message, found.length ? found : [intent], scope);
  /* A follow-up: by its own words first ("ומה זה פישינג?" is a definition), and only with none of its own, by the
     message it follows, with the intents it took from it */
  const ownIntents = intentsOf(message, scope);
  const own = replyModeOf(message, ownIntents.length ? ownIntents : ['general'], scope);
  return own !== 'general' ? own : replyModeOf(scrub(followed), found.length ? found : ['general'], scope);
}

/**
 * The prompt for a message. `budget` is the context budget, or a whole TokenBudget, whose extended budget is then
 * used for the messages that need it (adaptiveBudget)
 */
export function optimizePrompt(
  input: { message: string; history: readonly ChatTurn[]; context: GameContext },
  budget: number | TokenBudget = TOKEN_BUDGET,
): OptimizedPrompt {
  try {
    return optimize(input, budget);
  } finally {
    forgetMatches();
  }
}

function optimize(
  { message, history, context }: { message: string; history: readonly ChatTurn[]; context: GameContext },
  given: number | TokenBudget,
): OptimizedPrompt {
  const scope = scopeOf(context);
  const { intents: found, followUp, anchor } = classify(message, history, scope);
  const scrubbedMessage = scrub(message).trim();
  /* Nothing understood, but it names something the game shows: it is about that. The context stays the general
     one, since knowing the item is not knowing the question */
  const intent: Intent = found[0] ?? (namesAnItem(scrubbedMessage, scope) ? 'about_item' : 'general');
  const mode = modeOf(
    scrubbedMessage,
    intent,
    found,
    scope,
    followUp ? history[anchor ?? -1]?.text : undefined,
  );
  let parts = contextParts(context, found.length ? found : ['general'], scrubbedMessage, mode);
  /* A concern is followed for longer: what the student answers next ("בחיים האמיתיים") is understood by it */
  let turns = historyParts(history, followUp || mode === 'personal_concern', anchor);
  const budget = typeof given === 'number' ? given : adaptiveBudget(given, mode, followUp);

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
    mode,
    followUp,
    dropped: before - parts.length - turns.length,
    estimate: {
      context: estimateTokens(rendered),
      history: historyTokens(kept),
      message: estimateTokens(scrubbedMessage),
    },
  };
}
