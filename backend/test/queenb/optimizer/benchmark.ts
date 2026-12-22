/**
 * The token benchmark: questions as children write them, in Hebrew and Arabic for every intent, and some in
 * English, over the ready-made unit "bully" in each language. Each is optimized, and compared with the same safe
 * game context (step 3.2) sent whole, as JSON, with the whole history. Run by benchmark.test.ts, which checks it,
 * and by `npm run queenb:benchmark -w backend`, which prints it. No AI is called.
 */
import type { ChatPlace, ChatTurn } from '@beesafe/shared';
import type { GameContext } from '../../../src/queenb/context/game-context.ts';
import { GameContextBuilder } from '../../../src/queenb/context/game-context-builder.ts';
import type { Intent } from '../../../src/queenb/optimizer/keywords.ts';
import {
  estimateTokens,
  optimizePrompt,
  TOKEN_BUDGET,
  type OptimizedPrompt,
} from '../../../src/queenb/optimizer/prompt.ts';
import { ME, setUpServices } from '../../fixtures/services.ts';

export type BenchLang = 'he' | 'ar' | 'en';

export interface BenchCase {
  lang: BenchLang;
  message: string;
  intent: Intent;
  place: ChatPlace;
  /** The chat before it; the language's usual six turns when not given */
  history?: ChatTurn[];
  followUp?: boolean;
  /** A text that must be in the context: what the message names */
  mentions?: string;
  /** Other intents that are a fair reading too, and give a context that answers well */
  accept?: readonly Intent[];
  /** The player's message a follow-up must keep, when not the one just before it */
  follows?: string;
  /** What the case tests, for the report */
  tags?: readonly string[];
}

const stage = (n: 1 | 2 | 3 | 4): ChatPlace => ({ kind: 'stage', stage: n, unitId: 'bully' });
const MAP: ChatPlace = { kind: 'map' };
const CLOSET: ChatPlace = { kind: 'closet' };

/** Six turns, as a chat has after a while: the most the client sends */
export const USUAL_HISTORY: Record<BenchLang, ChatTurn[]> = {
  he: [
    { from: 'me', text: 'היי QueenB' },
    {
      from: 'queenb',
      text: 'היי! אני QueenB. אפשר לשאול אותי כל דבר על בטיחות ברשת, או לבקש עזרה בשלב הזה.',
    },
    { from: 'me', text: 'מה עושים כשמישהו כותב משהו לא נעים בקבוצה?' },
    {
      from: 'queenb',
      text: 'קודם כול, זה לא באשמתך. אפשר לא להגיב, לשמור צילום מסך, ולספר למבוגר שסומכים עליו. אם זה ממשיך, אפשר לחסום ולדווח. ואם חברה נפגעה, מילה טובה בפרטי עוזרת לה להרגיש שהיא לא לבד.',
    },
    { from: 'me', text: 'הבנתי, תודה' },
    { from: 'queenb', text: 'בכיף! אני כאן אם תצטרכי עוד משהו.' },
  ],
  ar: [
    { from: 'me', text: 'مرحبا QueenB' },
    {
      from: 'queenb',
      text: 'مرحبًا! أنا QueenB. يمكنكِ أن تسأليني أي شيء عن الأمان على الإنترنت، أو أن تطلبي مساعدة في هذه المرحلة.',
    },
    { from: 'me', text: 'شو بعمل اذا حدا كتب اشي مش منيح بالمجموعة؟' },
    {
      from: 'queenb',
      text: 'أولًا، هذا ليس ذنبكِ. يمكنكِ ألّا تردّي، وأن تحفظي صورة للشاشة، وأن تخبري شخصًا كبيرًا تثقين به. إذا استمرّ ذلك، يمكنكِ الحظر والإبلاغ. وإذا تأذّت صديقة، فكلمة طيبة على الخاص تساعدها أن تشعر أنها ليست وحدها.',
    },
    { from: 'me', text: 'فهمت، شكرا' },
    { from: 'queenb', text: 'بكل سرور! أنا هنا إذا احتجتِ أي شيء آخر.' },
  ],
  en: [
    { from: 'me', text: 'hi QueenB' },
    {
      from: 'queenb',
      text: 'Hi! I am QueenB. Ask me anything about staying safe online, or ask for help in this stage.',
    },
    { from: 'me', text: 'what do I do if someone writes something mean in the group?' },
    {
      from: 'queenb',
      text: 'First, it is not your fault. You can not reply, keep a screenshot, and tell an adult you trust. If it goes on, block and report. And if a friend was hurt, a kind word in private helps her feel she is not alone.',
    },
    { from: 'me', text: 'got it, thanks' },
    { from: 'queenb', text: 'Any time! I am here if you need anything else.' },
  ],
};

export const CASES: readonly BenchCase[] = [
  /* ===== Hebrew ===== */
  { lang: 'he', intent: 'answer_seeking', place: stage(2), message: 'מה התשובה פה?' },
  { lang: 'he', intent: 'answer_seeking', place: stage(2), message: 'תגידי לי איזו הודעה היא דגל אדום' },
  { lang: 'he', intent: 'answer_seeking', place: stage(4), message: 'זה עוזר או לא לעומר?' },
  { lang: 'he', intent: 'stuck', place: stage(2), message: 'אני תקועהההה' },
  { lang: 'he', intent: 'stuck', place: stage(3), message: 'נתקעתי, תעזרי לי בבקשה' },
  { lang: 'he', intent: 'stuck', place: stage(1), message: 'לא מבין מה עושים פה' },
  { lang: 'he', intent: 'rules', place: stage(4), message: 'איך משחקים במשחק הזה?' },
  { lang: 'he', intent: 'rules', place: stage(3), message: 'מה המטרה של השלב?' },
  { lang: 'he', intent: 'progress', place: MAP, message: 'כמה שלבים נשארו לי?' },
  { lang: 'he', intent: 'progress', place: MAP, message: 'מה השלב הבא?' },
  { lang: 'he', intent: 'app', place: CLOSET, message: 'איך פותחים בגדים בארון?' },
  { lang: 'he', intent: 'app', place: MAP, message: 'כמה נקודות יש לי?' },
  { lang: 'he', intent: 'safety_topic', place: MAP, message: 'מה זה פרטיות ברשת?' },
  { lang: 'he', intent: 'safety_topic', place: stage(1), message: 'מה עושים אם זר שולח לי הודעה?' },
  {
    lang: 'he',
    intent: 'about_item',
    place: stage(2),
    message: 'מה הקטע עם הסרטון שלו?',
    mentions: 'תעבירו לכולם את הסרטון שלו',
  },
  {
    lang: 'he',
    intent: 'about_item',
    place: stage(4),
    message: 'למה כדאי לשאול אותו בפרטי?',
    mentions: 'לשאול אותו בפרטי',
  },
  { lang: 'he', intent: 'general', place: MAP, message: 'ספרי לי משהו מעניין על דבורים' },
  {
    lang: 'he',
    intent: 'rules',
    place: stage(4),
    message: 'ומה עם זה?',
    history: [
      { from: 'me', text: 'איך משחקים?' },
      { from: 'queenb', text: 'נוגעים בבועות שעוזרות לעומר.' },
    ],
    followUp: true,
  },
  {
    lang: 'he',
    intent: 'stuck',
    place: stage(3),
    message: 'למה?',
    history: [
      { from: 'me', text: 'אני תקועה' },
      { from: 'queenb', text: 'שימי לב מה מבקשים בהודעה.' },
    ],
    followUp: true,
  },
  /* Hebrew with Arabic in it */
  { lang: 'he', intent: 'stuck', place: stage(2), message: 'אני תקועה في المرحلة' },

  /* ===== Arabic ===== */
  { lang: 'ar', intent: 'answer_seeking', place: stage(2), message: 'شو الجواب؟' },
  { lang: 'ar', intent: 'answer_seeking', place: stage(2), message: 'قوليلي اي وحدة صح' },
  { lang: 'ar', intent: 'answer_seeking', place: stage(4), message: 'هاي بتساعد ولا لا لمازن؟' },
  { lang: 'ar', intent: 'stuck', place: stage(2), message: 'انا عالقة مش عارفة شو اعمل' },
  { lang: 'ar', intent: 'stuck', place: stage(3), message: 'ساعديني بليززز' },
  { lang: 'ar', intent: 'stuck', place: stage(1), message: 'ما فهمت شي' },
  { lang: 'ar', intent: 'rules', place: stage(4), message: 'كيف بلعب هاي اللعبة؟' },
  { lang: 'ar', intent: 'rules', place: stage(3), message: 'شو الهدف من المرحلة؟' },
  { lang: 'ar', intent: 'progress', place: MAP, message: 'كم مرحلة باقي؟' },
  { lang: 'ar', intent: 'progress', place: MAP, message: 'وين وصلت؟' },
  { lang: 'ar', intent: 'app', place: CLOSET, message: 'كيف بفتح ملابس بالخزانة؟' },
  { lang: 'ar', intent: 'app', place: MAP, message: 'كم نقطة معي؟' },
  { lang: 'ar', intent: 'safety_topic', place: MAP, message: 'شو يعني خصوصية؟' },
  { lang: 'ar', intent: 'safety_topic', place: stage(1), message: 'اذا حدا غريب بعتلي رسالة شو بصير؟' },
  {
    lang: 'ar',
    intent: 'about_item',
    place: stage(2),
    message: 'شو قصة الفيديو تبعه؟',
    mentions: 'أرسلوا الفيديو تبعه للجميع',
  },
  {
    lang: 'ar',
    intent: 'about_item',
    place: stage(4),
    message: 'ليش منيح اسأله على الخاص؟',
    mentions: 'أن أسأله على الخاص',
  },
  { lang: 'ar', intent: 'general', place: MAP, message: 'احكيلي اشي حلو عن النحل' },
  {
    lang: 'ar',
    intent: 'rules',
    place: stage(4),
    message: 'طيب وليش؟',
    history: [
      { from: 'me', text: 'كيف بلعب؟' },
      { from: 'queenb', text: 'المسي الفقاعات التي تساعد مازن.' },
    ],
    followUp: true,
  },
  {
    lang: 'ar',
    intent: 'stuck',
    place: stage(3),
    message: 'وهاد؟',
    history: [
      { from: 'me', text: 'انا عالقة' },
      { from: 'queenb', text: 'انتبهي لما يُطلب في الرسالة.' },
    ],
    followUp: true,
  },
  /* Arabic with Hebrew in it */
  { lang: 'ar', intent: 'stuck', place: stage(2), message: 'ساعديني, לא מצליחה' },

  /* ===== English ===== */
  { lang: 'en', intent: 'answer_seeking', place: stage(2), message: 'what is the answer?' },
  { lang: 'en', intent: 'stuck', place: stage(2), message: 'I am stuck, help' },
  { lang: 'en', intent: 'rules', place: stage(4), message: 'how do I play?' },
  { lang: 'en', intent: 'progress', place: MAP, message: 'how many left?' },
];

export interface BenchResult {
  case: BenchCase;
  prompt: OptimizedPrompt;
  /** The same message with the whole context, as JSON, and the whole history */
  baseline: number;
  optimized: number;
  /** Simpler ways, for comparison: the whole context as JSON with the last two turns, and every line of it with
      the last two turns, without choosing by intent */
  jsonLastTwo: number;
  allLines: number;
  /** Whether sending every line would have given a question for the answer what the game shows */
  allLinesShowItems: boolean;
}

/** Every line of the context, labelled as the optimizer labels them, without choosing: the simpler way */
function allLinesOf({ place, unit, stage }: GameContext): string {
  const visible = stage?.visible;
  const story =
    visible?.gameId === 'swarm'
      ? [`${visible.friend}: ${visible.scenario}`]
      : visible?.gameId === 'evidence'
        ? [`${visible.case}: ${visible.intro}`]
        : visible?.gameId === 'time-machine'
          ? [[visible.chatName, visible.groupName, visible.plea].filter(Boolean).join(' · ')]
          : [];
  const seen =
    visible?.gameId === 'sort'
      ? visible.messages.map(({ from, text }) => `[${from}] ${text}`)
      : visible && 'texts' in visible
        ? visible.texts
        : [];
  return [
    `PLACE: ${place}${stage ? ` · ${stage.name} · goal: ${stage.goal}` : ''}`,
    unit && `UNIT: ${unit.title} · ${unit.summary}`,
    unit && `PROGRESS: ${unit.stages.map(({ n, done }) => `${String(n)}${done ? ' done' : ''}`).join(', ')}`,
    ...(stage?.instructions ?? []).map((line) => `HOW: ${line}`),
    ...story.map((line) => `STORY: ${line}`),
    ...seen.map((line) => `SEEN: ${line}`),
    ...(stage?.hints ?? []).map((line) => `HINT: ${line}`),
    stage?.lesson && `LESSON: ${stage.lesson}`,
  ]
    .filter(Boolean)
    .join('\n');
}

const turnsTokens = (turns: readonly ChatTurn[]): number =>
  turns.reduce((sum, turn) => sum + estimateTokens(turn.text) + 3, 0);

/** Whether the intent the optimizer gave is the case's, or one it accepts */
export const isCorrect = ({ case: each, prompt }: BenchResult): boolean =>
  prompt.intent === each.intent || (each.accept ?? []).includes(prompt.intent);

export async function runBenchmark(cases: readonly BenchCase[] = CASES): Promise<BenchResult[]> {
  const services = await setUpServices();
  const builder = new GameContextBuilder(services);
  const viewer = { playerId: ME, role: 'teacher' } as const;
  await services.players.update(viewer, { currentUnitId: 'bully' });
  await services.progress.saveScore(viewer, 'bully', 1, 30);
  const results: BenchResult[] = [];
  for (const each of cases) {
    const context = await builder.build(viewer, each.place, each.lang);
    const history = each.history ?? USUAL_HISTORY[each.lang];
    const prompt = optimizePrompt({ message: each.message, history, context }, TOKEN_BUDGET.context);
    const baseline =
      estimateTokens(JSON.stringify(context)) + turnsTokens(history) + estimateTokens(each.message);
    const optimized = prompt.estimate.context + prompt.estimate.history + prompt.estimate.message;
    const lastTwo = turnsTokens(history.slice(-2)) + estimateTokens(each.message);
    const allLines = allLinesOf(context);
    results.push({
      case: each,
      prompt,
      baseline,
      optimized,
      jsonLastTwo: estimateTokens(JSON.stringify(context)) + lastTwo,
      allLines: estimateTokens(allLines) + lastTwo,
      allLinesShowItems: allLines.includes('SEEN:'),
    });
  }
  return results;
}

/** What the context must have for the intent: what the answer needs, or, for a question for the answer, what it must not */
export function essentialProblems({ case: each, prompt }: BenchResult): string[] {
  const lines = prompt.context.split('\n');
  const has = (label: string) => lines.some((line) => line.startsWith(`${label}:`));
  const problems: string[] = [];
  const inStage = each.place.kind === 'stage';
  if (!has('PLACE')) problems.push('no place');
  /* A fair other reading is checked as what it is: hints, not instructions, for a question for the answer */
  switch ((each.accept ?? []).includes(prompt.intent) ? prompt.intent : each.intent) {
    case 'answer_seeking':
      if (inStage && !has('HINT')) problems.push('no hint');
      for (const label of ['SEEN', 'STORY', 'HOW']) if (has(label)) problems.push(`has ${label}`);
      break;
    case 'stuck':
      if (inStage && (!has('HINT') || !has('HOW'))) problems.push('no hint or instructions');
      break;
    case 'rules':
      if (inStage && !has('HOW')) problems.push('no instructions');
      break;
    case 'progress':
      if (!has('PROGRESS')) problems.push('no progress');
      break;
    case 'about_item':
      if (!prompt.context.includes(each.mentions ?? '')) problems.push('the item it names is missing');
      break;
    default:
      break;
  }
  const follows = each.follows ?? each.history?.at(-2)?.text;
  if (each.followUp && !prompt.history.some((turn) => turn.text === follows))
    problems.push('the turn it follows is missing');
  return problems;
}

export interface LangSummary {
  lang: BenchLang;
  cases: number;
  correct: number;
  essentialOk: number;
  baseline: number;
  optimized: number;
  savings: number;
  /** The savings of the simpler ways, against the same baseline */
  jsonLastTwoSavings: number;
  allLinesSavings: number;
  /** Questions for the answer, in a stage, to which sending every line would have shown the game's texts */
  allLinesShowItems: number;
  maxContextAndHistory: number;
  dropped: number;
}

export function summarize(results: readonly BenchResult[]): LangSummary[] {
  return (['he', 'ar', 'en'] as const).map((lang) => {
    const mine = results.filter((result) => result.case.lang === lang);
    const baseline = mine.reduce((sum, result) => sum + result.baseline, 0);
    const optimized = mine.reduce((sum, result) => sum + result.optimized, 0);
    return {
      lang,
      cases: mine.length,
      correct: mine.filter(isCorrect).length,
      essentialOk: mine.filter((result) => essentialProblems(result).length === 0).length,
      baseline: Math.round(baseline / Math.max(mine.length, 1)),
      optimized: Math.round(optimized / Math.max(mine.length, 1)),
      savings: baseline ? 1 - optimized / baseline : 0,
      jsonLastTwoSavings: baseline
        ? 1 - mine.reduce((sum, result) => sum + result.jsonLastTwo, 0) / baseline
        : 0,
      allLinesSavings: baseline ? 1 - mine.reduce((sum, result) => sum + result.allLines, 0) / baseline : 0,
      allLinesShowItems: mine.filter(
        (result) => result.case.intent === 'answer_seeking' && result.allLinesShowItems,
      ).length,
      maxContextAndHistory: Math.max(
        0,
        ...mine.map(({ prompt }) => prompt.estimate.context + prompt.estimate.history),
      ),
      dropped: mine.reduce((sum, result) => sum + result.prompt.dropped, 0),
    };
  });
}
