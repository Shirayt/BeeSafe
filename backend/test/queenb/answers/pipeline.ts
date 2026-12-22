/**
 * The whole chat, offline: what answers each question, before the direct answers and after them, with the client's
 * and the server's own code. No AI is called, nothing is logged, and nothing is kept but the numbers here. Run by
 * pipeline.test.ts, which checks it, and by `npm run queenb:benchmark -w backend`, which prints it.
 *
 * Before (the chat as it was): the client's approved safety, then her ready-made answers and hints (without the
 * answers about herself, and with the hint patterns of before), then the server's safety, then the AI.
 * After: the client's approved safety; the shared check, which sends what it finds to the server's safety and never
 * answers; her answers about herself; her ready-made answers and hints; the server's safety; the server's direct
 * answers; then the AI.
 *
 * Tokens are estimates (estimateTokens), of what one AI call is sent: the system instructions and the user turn, as
 * the provider gets them (chat-input.ts), and the most it may write back (TOKEN_BUDGET.output).
 */
import type { ChatPlace, ChatTurn, QueenbChatRequest } from '@beesafe/shared';
import { queenb as arabicLines } from '../../../../frontend/src/content/ar/queenb.ts';
import { queenb as hebrewLines } from '../../../../frontend/src/content/he/queenb.ts';
import type { QueenBLines } from '../../../../frontend/src/content/types.ts';
import { replyTo, safetyWordsFrom, serverFirst } from '../../../../frontend/src/queenb/buddy/answers.ts';
import { directAnswer, type DirectKind } from '../../../src/queenb/answers/direct.ts';
import { buildChatInput } from '../../../src/queenb/chat-input.ts';
import type { GameContext } from '../../../src/queenb/context/game-context.ts';
import { GameContextBuilder } from '../../../src/queenb/context/game-context-builder.ts';
import { estimateTokens, TOKEN_BUDGET } from '../../../src/queenb/optimizer/prompt.ts';
import { renderUserTurn } from '../../../src/queenb/safety/instructions.ts';
import { screenRequest } from '../../../src/queenb/safety/safety.ts';
import { newUnit } from '../../fixtures/content.ts';
import { ME, setUpServices } from '../../fixtures/services.ts';
import type { Intent } from '../../../src/queenb/optimizer/keywords.ts';
import { CASES, USUAL_HISTORY, type BenchCase } from '../optimizer/benchmark.ts';
import {
  ARABIC_HELD_OUT,
  ARABIC_HELD_OUT_2,
  ARABIC_INDEPENDENT,
  HEBREW_HELD_OUT,
  HEBREW_HELD_OUT_2,
  HEBREW_INDEPENDENT,
} from '../optimizer/independent-cases.ts';
import { ARABIC_DIRECT, HEBREW_DIRECT, TEACHER, type DirectCase } from './direct-cases.ts';
import {
  ARABIC_NATURAL,
  ARABIC_NATURAL_HELD_OUT,
  HEBREW_NATURAL,
  HEBREW_NATURAL_HELD_OUT,
} from './natural-cases.ts';

export type PipeLang = 'he' | 'ar';

/** What answered: the client (`local …`), the server without the AI, or the AI */
export type Outcome = 'local safety' | 'local ready' | 'server safety' | 'refused' | 'direct' | 'ai';

/** A question of any of the sets, as the pipeline needs it */
export interface PipeCase {
  set: string;
  lang: PipeLang;
  message: string;
  place: ChatPlace;
  history: ChatTurn[];
  /** For a labelled case: the direct answer wanted, her answer about herself (`about`), or null for neither */
  direct?: DirectKind | 'about' | null;
  /** For a case of the token benchmark: the intent a person gave it */
  intent?: Intent;
  accept?: readonly Intent[];
  note?: string;
}

export interface PipeResult {
  case: PipeCase;
  before: Outcome;
  after: Outcome;
  /** The direct answer given after, if any */
  direct: { kind: DirectKind; text: string } | null;
  /** Whether the client answered after with one of her answers about herself */
  about: boolean;
  /** Estimated input tokens of one AI call for the question, and the whole context sent as JSON with the history */
  aiInput: number;
  naive: number;
  /** Whether the server was asked at all, before and after (a request, whether or not it called the AI) */
  serverBefore: boolean;
  serverAfter: boolean;
}

const LINES: Record<PipeLang, QueenBLines> = { he: hebrewLines, ar: arabicLines };

/** The hint patterns before this change: a hint only for "רמז" and "تلميح" */
const HINT_BEFORE: Record<PipeLang, RegExp> = { he: /רמז/, ar: /تلميح/ };

/** The lines as they were: no answers about herself, and the hint pattern of before */
const linesBefore = (lang: PipeLang): QueenBLines => ({
  ...LINES[lang],
  about: [],
  answers: LINES[lang].answers.map((each) =>
    each.useStageHint ? { ...each, pattern: HINT_BEFORE[lang] } : each,
  ),
});

/** The server, without the AI: its safety, then (after) its direct answers */
function server(request: QueenbChatRequest, context: GameContext, withDirect: boolean) {
  const screened = screenRequest(request);
  if (screened.outcome === 'reply') return { outcome: 'server safety' as const, direct: null };
  if (screened.outcome === 'refuse') return { outcome: 'refused' as const, direct: null };
  const direct = withDirect ? directAnswer(request.message, context, request.lang) : null;
  return direct ? { outcome: 'direct' as const, direct } : { outcome: 'ai' as const, direct: null };
}

function client(message: string, lines: QueenBLines, inStage: boolean) {
  const words = safetyWordsFrom(lines);
  const reply = replyTo(message, { lines, words, nextHint: () => (inStage ? 'HINT' : undefined) });
  return { reply, first: serverFirst(message, { lines, words }) };
}

export async function runPipeline(cases: readonly PipeCase[]): Promise<PipeResult[]> {
  const services = await setUpServices();
  const builder = new GameContextBuilder(services);
  const viewer = { playerId: ME, role: 'teacher' } as const;
  await services.players.update(viewer, { currentUnitId: 'bully' });
  await services.progress.saveScore(viewer, 'bully', 1, 30);
  /* A teacher's unit, in the template, with its first stage finished */
  const { unit } = await services.units.create(viewer, newUnit('יחידה של מורה'));
  await services.progress.saveScore(viewer, unit.id, 1, 30);
  const placeOf = (place: ChatPlace): ChatPlace =>
    place.kind === 'stage' && place.unitId === TEACHER ? { ...place, unitId: unit.id } : place;

  const results: PipeResult[] = [];
  for (const each of cases) {
    const place = placeOf(each.place);
    const context = await builder.build(viewer, place, each.lang);
    const request: QueenbChatRequest = {
      message: each.message,
      history: each.history,
      lang: each.lang,
      place,
    };
    const inStage = place.kind === 'stage';

    /* Before */
    const old = client(each.message, linesBefore(each.lang), inStage);
    const before: Outcome =
      old.reply.source === 'safety'
        ? 'local safety'
        : old.reply.source !== 'none'
          ? 'local ready'
          : server(request, context, false).outcome;

    /* After */
    const now = client(each.message, LINES[each.lang], inStage);
    let after: Outcome;
    let direct: PipeResult['direct'] = null;
    /* As Buddy.send, with the server's chat on: what serverFirst names goes to the server first */
    if (now.first) ({ outcome: after, direct } = server(request, context, true));
    else if (now.reply.source === 'safety') after = 'local safety';
    else if (now.reply.source !== 'none') after = 'local ready';
    else ({ outcome: after, direct } = server(request, context, true));

    const about =
      after === 'local ready' && LINES[each.lang].about.some(({ answer }) => answer === now.reply.text);
    const input = buildChatInput(request, context);
    results.push({
      case: each,
      before,
      after,
      direct,
      about,
      aiInput: estimateTokens(input.system) + estimateTokens(renderUserTurn(input.prompt)),
      naive:
        estimateTokens(input.system) +
        estimateTokens(JSON.stringify(context)) +
        each.history.reduce((sum, turn) => sum + estimateTokens(turn.text) + 3, 0) +
        estimateTokens(each.message),
      serverBefore: !before.startsWith('local'),
      serverAfter: !after.startsWith('local'),
    });
  }
  return results;
}

/** A case of the token benchmark, in Hebrew or Arabic, as the pipeline takes it */
export const fromBench = (set: string, cases: readonly BenchCase[]): PipeCase[] =>
  cases.flatMap((each) =>
    each.lang === 'en'
      ? []
      : [
          {
            set,
            lang: each.lang,
            message: each.message,
            place: each.place,
            history: each.history ?? USUAL_HISTORY[each.lang],
            intent: each.intent,
            ...(each.accept && { accept: each.accept }),
          },
        ],
  );

/** A labelled direct case, as the pipeline takes it: with the language's usual six turns before it */
export const fromDirect = (set: string, cases: readonly DirectCase[]): PipeCase[] =>
  cases.map((each) => ({
    set,
    lang: each.lang,
    message: each.message,
    place: each.place,
    history: each.history ?? USUAL_HISTORY[each.lang],
    direct: each.direct,
    ...(each.note !== undefined && { note: each.note }),
  }));

/**
 * Which of the token benchmark's intents a direct answer fits: a person labelled those questions for the optimizer,
 * not for these answers. "Where am I" and "the goal" may be labelled either way
 */
const FITS: Record<DirectKind, readonly Intent[]> = {
  whichStage: ['progress', 'rules', 'general'],
  howToPlay: ['rules', 'stuck'],
  goal: ['rules', 'general'],
  progress: ['progress'],
};

/**
 * Why a direct answer was wrong, or null when it was right or none was given. A labelled case wants its own kind
 * (or none); a benchmark case, a kind its intent fits
 */
export function wrongDirect(result: PipeResult): string | null {
  const { case: each, direct } = result;
  if (each.direct !== undefined) {
    const given = givenOf(result);
    if (given === null || given === each.direct) return null;
    return `answered ${given}, wanted ${String(each.direct)}`;
  }
  if (!direct) return null;
  const intents = [each.intent, ...(each.accept ?? [])];
  return intents.some((intent) => intent && FITS[direct.kind].includes(intent))
    ? null
    : `answered ${direct.kind} to a question labelled ${String(each.intent)}`;
}

/** What the labelled question was answered with: a direct answer's kind, `about`, or null for neither */
export const givenOf = ({ direct, about }: PipeResult): DirectKind | 'about' | null =>
  direct?.kind ?? (about ? 'about' : null);

/** A labelled question that wanted an answer without the AI and got none: not wrong, but a call not saved */
export const missedDirect = (result: PipeResult): boolean =>
  result.case.direct !== undefined && result.case.direct !== null && givenOf(result) === null;

export interface PipeSummary {
  lang: PipeLang;
  questions: number;
  aiBefore: number;
  aiAfter: number;
  /** Of the AI calls before, the share the change saves */
  avoided: number;
  direct: number;
  /** Answered by the client's answers about herself or the new hint patterns, which were AI calls before */
  localNew: number;
  serverBefore: number;
  serverAfter: number;
  wrong: number;
  missed: number;
  /** Labelled questions that want an answer without the AI, and those that got the right one */
  wanted: number;
  covered: number;
  /** Estimated tokens across the whole set: every question to the AI with the whole context, before, after */
  naiveInput: number;
  inputBefore: number;
  inputAfter: number;
  /** The same with the most each AI call may write back */
  totalBefore: number;
  totalAfter: number;
}

export function summarizePipeline(results: readonly PipeResult[]): PipeSummary[] {
  return (['he', 'ar'] as const).map((lang) => {
    const mine = results.filter((each) => each.case.lang === lang);
    const aiBefore = mine.filter((each) => each.before === 'ai');
    const aiAfter = mine.filter((each) => each.after === 'ai');
    const sum = (list: readonly PipeResult[]) => list.reduce((total, each) => total + each.aiInput, 0);
    const output = TOKEN_BUDGET.output;
    return {
      lang,
      questions: mine.length,
      aiBefore: aiBefore.length,
      aiAfter: aiAfter.length,
      avoided: aiBefore.length ? 1 - aiAfter.length / aiBefore.length : 0,
      direct: mine.filter((each) => each.after === 'direct').length,
      localNew: mine.filter((each) => each.before === 'ai' && each.after === 'local ready').length,
      serverBefore: mine.filter((each) => each.serverBefore).length,
      serverAfter: mine.filter((each) => each.serverAfter).length,
      wrong: mine.filter((each) => wrongDirect(each) !== null).length,
      missed: mine.filter(missedDirect).length,
      wanted: mine.filter(({ case: each }) => each.direct !== undefined && each.direct !== null).length,
      covered: mine.filter(
        (each) =>
          each.case.direct !== undefined && each.case.direct !== null && givenOf(each) === each.case.direct,
      ).length,
      naiveInput: mine.reduce((total, each) => total + each.naive, 0),
      inputBefore: sum(aiBefore),
      inputAfter: sum(aiAfter),
      totalBefore: sum(aiBefore) + aiBefore.length * output,
      totalAfter: sum(aiAfter) + aiAfter.length * output,
    };
  });
}

/** Every question of the sets, in Hebrew and Arabic: the token benchmark's, the independent and held-out ones, and the labelled direct ones */
export const pipelineCases = (): PipeCase[] => [
  ...fromBench('benchmark', CASES),
  ...fromBench('independent', [...HEBREW_INDEPENDENT, ...ARABIC_INDEPENDENT]),
  ...fromBench('held out', [
    ...HEBREW_HELD_OUT,
    ...HEBREW_HELD_OUT_2,
    ...ARABIC_HELD_OUT,
    ...ARABIC_HELD_OUT_2,
  ]),
  ...fromDirect('direct', [...HEBREW_DIRECT, ...ARABIC_DIRECT]),
  ...fromDirect('natural', [...HEBREW_NATURAL, ...ARABIC_NATURAL]),
  ...fromDirect('natural held out', [...HEBREW_NATURAL_HELD_OUT, ...ARABIC_NATURAL_HELD_OUT]),
];
