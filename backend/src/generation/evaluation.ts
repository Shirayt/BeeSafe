/**
 * An evaluation of unit generation (step 10a, before a paid provider is chosen in 10b). It runs a fixed set of unfamiliar topics
 * in every generation language through the real service, with any provider, and measures what can be measured by a program. What cannot
 * (is it true, is the explanation sound, would a 12-year-old follow it) goes to a person on a rating sheet. The same set and
 * the same measures for every candidate model, so the choice is a comparison and not a reputation.
 *
 * The program's measures are signs, not grades: a heuristic cannot say a story is good. They catch the ways a draft is
 * structurally weak while still passing the validator (a thin story, clues that do not support the connections, wrong answers a
 * child can dismiss by one word), and they are the same for every provider.
 */
import {
  GENERATION_LANGS,
  adviceV5,
  type GenerateUnitRequest,
  type GenerationAgeGroup,
  type GenerationLang,
  type GenerationFailureDetails,
  type GenerationUsage,
  type UnitV5,
} from '@beesafe/shared';
import { AppError } from '../errors/app-error.ts';
import { GenerationLimits } from './limits.ts';
import { MAX_WORDS_PER_SENTENCE } from './prompt.ts';
import type { GenerationProvider } from './provider.ts';
import { UnitGenerationService, type UnitGenerationOptions } from '../services/unit-generation.service.ts';

/* ===== The fixed set ===== */

export interface EvalTopic {
  id: string;
  ageGroup: GenerationAgeGroup;
  topic: Record<GenerationLang, string>;
}

/** Topics no game or example was written for. Do not change them between candidates: change them only with a new set name */
export const EVAL_SET = 'topics-2026-12-3langs';
export const EVAL_TOPICS: readonly EvalTopic[] = [
  {
    id: 'fake-giveaways',
    ageGroup: '10-12',
    topic: { he: 'הגרלות מזויפות ברשת', ar: 'مسابقات وهمية على الإنترنت', en: 'Fake online giveaways' },
  },
  {
    id: 'game-impersonation',
    ageGroup: '10-12',
    topic: {
      he: 'התחזות לשחקן אחר במשחק מקוון',
      ar: 'انتحال شخصية لاعب آخر في لعبة إلكترونية',
      en: 'Impersonating another player in an online game',
    },
  },
  {
    id: 'ai-fake-photos',
    ageGroup: '13-15',
    topic: {
      he: 'תמונות מזויפות שנוצרו בבינה מלאכותית',
      ar: 'صور مزيفة صنعها الذكاء الاصطناعي',
      en: 'Fake photos made with AI',
    },
  },
  {
    id: 'social-manipulation',
    ageGroup: '13-15',
    topic: {
      he: 'מניפולציה ברשתות חברתיות',
      ar: 'التلاعب في وسائل التواصل الاجتماعي',
      en: 'Manipulation on social media',
    },
  },
  {
    id: 'fake-jobs',
    ageGroup: '16-18',
    topic: { he: 'הצעות עבודה מזויפות', ar: 'عروض عمل مزيفة', en: 'Fake job offers' },
  },
  {
    id: 'financial-scams',
    ageGroup: '16-18',
    topic: { he: 'הונאות כספיות ברשת', ar: 'الاحتيال المالي عبر الإنترنت', en: 'Online money scams' },
  },
];

export interface EvalCase {
  id: string;
  request: GenerateUnitRequest;
}

export const evalCases = (topics: readonly EvalTopic[] = EVAL_TOPICS): EvalCase[] =>
  topics.flatMap(({ id, ageGroup, topic }) =>
    GENERATION_LANGS.map((lang) => ({
      id: `${id}.${lang}`,
      request: { topic: topic[lang], ageGroup, lang },
    })),
  );

/* ===== What a program can measure of a draft ===== */

export interface DraftMetrics {
  /** The share of the topic's words found in the title, summary, brief and scenario: does the story stay on the topic */
  topicGrounding: number;
  clues: number;
  appsWithClues: number;
  connections: number;
  /** The validator's advice: clues no connection uses, apps with too few or too many clues, uneven explanations */
  adviceCount: number;
  /** The share of connections whose wrong explanations are within 0.6 to 1.6 times the length of the right one */
  optionLengthBalance: number;
  /** Wrong explanations that say "always" or "never" or are nearly the right one: a child dismisses them by one word */
  weakWrongOptions: number;
  wrongOptions: number;
  /** The share of the stage 3 warning signs that stage 2 also names: one story, taught the same way in two games */
  signOverlap: number;
  /** The share of stages 1 to 3 that name the stage 4 friend */
  friendInStages: number;
  /** Average words in a sentence, over every story text, and whether that suits the age group */
  wordsPerSentence: number;
  readableForAge: boolean;
  /** The most the same text is repeated across the unit: 1 means nothing repeats */
  maxRepeat: number;
}

const WORD = /[\p{L}\p{N}]+/gu;
const words = (text: string): string[] => text.toLowerCase().match(WORD) ?? [];
/* Said with the marks (niqqud, harakat) taken off */
const ABSOLUTES: Record<GenerationLang, RegExp> = {
  he: /(?:^|\s)(?:תמיד|אף פעם|לעולם|בשום|כולם|אף אחד)(?:\s|$)/u,
  ar: /(?:^|\s)(?:دائما|دائم|أبدا|ابدا|لا أحد|لا احد|الجميع|كل الناس)(?:\s|$)/u,
  en: /\b(?:always|never|everyone|everybody|no one|nobody)\b/iu,
};
const withoutMarks = (text: string): string => text.replace(/\p{M}/gu, '');

/** The longest sentence that still suits each age: the same numbers the prompt asks for */
export { MAX_WORDS_PER_SENTENCE };

const jaccard = (a: string[], b: string[]): number => {
  const [x, y] = [new Set(a), new Set(b)];
  const both = [...x].filter((word) => y.has(word)).length;
  return x.size + y.size - both === 0 ? 0 : both / (x.size + y.size - both);
};

/** The messages of stage 2: the common pool, or those of the worlds when each has its own */
const kingdomMessages = (s2: UnitV5['s2']) =>
  s2.messages ?? s2.worlds?.flatMap(({ messages }) => messages ?? []) ?? [];

/** Keys whose values are references or catalog words, never authored text */
const NOT_AUTHORED = /^(?:id|ref|a|b|of|app|type|kind|picture|screen|world|direction|color|[a-z]+Id)$/u;

/** Every text the model wrote anywhere inside a value: senders, items, hints and messages, but not IDs or catalog words */
function authoredTexts(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(authoredTexts);
  if (value && typeof value === 'object')
    return Object.entries(value).flatMap(([key, each]) =>
      NOT_AUTHORED.test(key) ? [] : authoredTexts(each),
    );
  return [];
}

/** The one-letter words Hebrew and Arabic join to the front of a name, at most two: "ליעל", "כשיעל", "وليلى" (so not "וכשיעל") */
const NAME_PREFIXES: Record<GenerationLang, string> = { he: '[ובכלמש]{0,2}', ar: '[وفبلك]{0,2}', en: '' };

/** What may not touch a whole name: a letter, a mark, a digit or a joining "_" */
const WORD_PART = '[\\p{L}\\p{M}\\p{N}\\p{Pc}]';

/** A whole name, in any case and without vowel marks, with the language's joined prefixes: "Maya" in "maya's", not
    "May" in "Maybe" or "Maya" in "Maya_2"; "יעל" in "לְיַעֵל", not "חן" in "במבחן" */
function nameMatcher(name: string, lang: GenerationLang): (text: string) => boolean {
  const escaped = withoutMarks(name.trim()).replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  const pattern = new RegExp(`(?<!${WORD_PART})${NAME_PREFIXES[lang]}${escaped}(?!${WORD_PART})`, 'iu');
  return (text) => pattern.test(withoutMarks(text));
}

function storyTexts(unit: UnitV5): string[] {
  const { s1, s2, s3, s4 } = unit;
  return [
    unit.summary,
    s1.brief.text,
    s1.lesson,
    ...s1.connections.flatMap(({ answer, wrong }) => [answer, ...wrong]),
    ...kingdomMessages(s2).flatMap(({ text, why }) => [text, why]),
    ...s3.warnings.flatMap(({ text, why, reply }) => [text, why, reply]),
    s4.scenario,
    ...s4.helpful.map(({ why }) => why),
    ...s4.harmful.map(({ why }) => why),
  ].filter((text) => text.length > 0);
}

export function measureDraft(unit: UnitV5, { topic, ageGroup, lang }: GenerateUnitRequest): DraftMetrics {
  const { s1, s2, s3, s4 } = unit;
  const clueItems = s1.items.filter(({ clue }) => clue === true);
  const grounded = `${unit.title} ${unit.summary} ${s1.brief.text} ${s4.scenario}`.toLowerCase();
  const topicWords = words(topic).filter((word) => word.length >= 3);
  const balance = s1.connections.filter(({ answer, wrong }) =>
    wrong.every((each) => each.length >= 0.6 * answer.length && each.length <= 1.6 * answer.length),
  ).length;
  let weak = 0;
  for (const { answer, wrong } of s1.connections)
    for (const each of wrong)
      if (ABSOLUTES[lang].test(withoutMarks(each)) || jaccard(words(each), words(answer)) >= 0.6) weak += 1;
  const signs2 = new Set(
    kingdomMessages(s2).flatMap(({ sign }) => (sign ? [sign.trim().toLowerCase()] : [])),
  );
  const signs3 = s3.warnings.map(({ sign }) => sign.trim().toLowerCase());
  const friend = nameMatcher(s4.friend, lang);
  const named = (stage: unknown): boolean => authoredTexts(stage).some(friend);
  const sentences = storyTexts(unit).flatMap((text) =>
    text.split(/[.!?؟…]+/u).filter((part) => words(part).length > 0),
  );
  const perSentence =
    sentences.reduce((sum, part) => sum + words(part).length, 0) / Math.max(sentences.length, 1);
  const counts = new Map<string, number>();
  for (const text of storyTexts(unit)) counts.set(text, (counts.get(text) ?? 0) + 1);
  return {
    topicGrounding: topicWords.length
      ? topicWords.filter((word) => grounded.includes(word)).length / topicWords.length
      : 1,
    clues: clueItems.length,
    appsWithClues: new Set(clueItems.map(({ app }) => app)).size,
    connections: s1.connections.length,
    adviceCount: adviceV5(unit).length,
    optionLengthBalance: s1.connections.length ? balance / s1.connections.length : 0,
    weakWrongOptions: weak,
    wrongOptions: s1.connections.length * 3,
    signOverlap: signs3.length ? signs3.filter((sign) => signs2.has(sign)).length / signs3.length : 0,
    friendInStages: [s1, s2, s3].filter(named).length / 3,
    wordsPerSentence: Math.round(perSentence * 10) / 10,
    readableForAge: perSentence <= MAX_WORDS_PER_SENTENCE[ageGroup],
    maxRepeat: Math.max(1, ...counts.values()),
  };
}

/* ===== Running it ===== */

export interface EvalRow {
  caseId: string;
  request: GenerateUnitRequest;
  ok: boolean;
  attempts: number;
  truncatedAttempts: number;
  ms: number;
  usage: GenerationUsage | null;
  /** The HTTP status and code of the failure, when there is one */
  failure: { status: number; code: string; reason?: string } | null;
  metrics: DraftMetrics | null;
  draft: UnitV5 | null;
}

export interface EvalRunOptions {
  provider: GenerationProvider;
  cases?: EvalCase[];
  /** Service settings (attempts, timeouts, budget), the same as production's unless a candidate needs more */
  service?: Partial<UnitGenerationOptions>;
  clock?: () => number;
}

export async function runEvaluation({
  provider,
  cases = evalCases(),
  service,
  clock = Date.now,
}: EvalRunOptions): Promise<EvalRow[]> {
  const generation = new UnitGenerationService({
    provider,
    /* One teacher, one case at a time: the evaluation is not what the limits are for */
    limits: new GenerationLimits({ perTeacher: 100_000, windowMs: 1000, concurrent: 1 }),
    ...service,
  });
  const rows: EvalRow[] = [];
  for (const { id, request } of cases) {
    const started = clock();
    try {
      const result = await generation.generate('evaluation', request);
      rows.push({
        caseId: id,
        request,
        ok: true,
        attempts: result.attempts,
        truncatedAttempts: result.truncatedAttempts ?? 0,
        ms: clock() - started,
        usage: result.usage,
        failure: null,
        metrics: measureDraft(result.draft, request),
        draft: result.draft,
      });
    } catch (error) {
      if (!(error instanceof AppError)) throw error;
      const details = error.details as
        | (Partial<
            Pick<
              GenerationFailureDetails,
              'attempts' | 'policy' | 'providerStatus' | 'truncatedAttempts' | 'usage'
            >
          > & {
            reason?: string;
          })
        | undefined;
      let reason = details?.reason;
      if (details?.policy?.some(({ code }) => code === 'flagged')) reason = 'policy:flagged';
      if (details?.providerStatus !== undefined) reason = `provider:${String(details.providerStatus)}`;
      rows.push({
        caseId: id,
        request,
        ok: false,
        attempts: details?.attempts ?? 0,
        truncatedAttempts: details?.truncatedAttempts ?? 0,
        ms: clock() - started,
        usage: details?.usage ?? null,
        failure: {
          status: error.status,
          code: error.code,
          ...(reason && { reason }),
        },
        metrics: null,
        draft: null,
      });
    }
  }
  return rows;
}

/* ===== Summary ===== */

export interface Pricing {
  /** Money for a million tokens, in any one currency. Zero when unknown: the cost is then not reported */
  inputPerMillion: number;
  outputPerMillion: number;
}

export interface EvalSummary {
  cases: number;
  /** A valid draft on the first answer: the model alone, with no help from the correction loop */
  firstAttemptValid: number;
  /** A valid draft in the end */
  eventuallyValid: number;
  meanAttempts: number;
  truncatedAttempts: number;
  medianMs: number;
  p95Ms: number;
  inputTokens: number;
  outputTokens: number;
  /** Per valid draft: what the whole run cost divided by the drafts that came out */
  costPerValidDraft: number | null;
  failures: Record<string, number>;
  /** The mean of each measure over the valid drafts */
  metrics: Partial<Record<keyof DraftMetrics, number>>;
  byLang: Record<string, { cases: number; firstAttemptValid: number; readableForAge: number }>;
  byAge: Record<string, { cases: number; firstAttemptValid: number; readableForAge: number }>;
}

const mean = (values: number[]): number =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
const quantile = (values: number[], q: number): number => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))] ?? 0;
};
const round = (value: number, digits = 3): number => Math.round(value * 10 ** digits) / 10 ** digits;

export function summarize(rows: EvalRow[], pricing?: Pricing): EvalSummary {
  const valid = rows.filter(({ ok }) => ok);
  const inputTokens = rows.reduce((sum, { usage }) => sum + (usage?.inputTokens ?? 0), 0);
  const outputTokens = rows.reduce((sum, { usage }) => sum + (usage?.outputTokens ?? 0), 0);
  const money =
    pricing && (pricing.inputPerMillion > 0 || pricing.outputPerMillion > 0)
      ? (inputTokens * pricing.inputPerMillion + outputTokens * pricing.outputPerMillion) / 1_000_000
      : null;
  const failures: Record<string, number> = {};
  for (const { failure } of rows)
    if (failure)
      failures[`${failure.code}${failure.reason ? `:${failure.reason}` : ''}`] =
        (failures[`${failure.code}${failure.reason ? `:${failure.reason}` : ''}`] ?? 0) + 1;
  const names = Object.keys(valid[0]?.metrics ?? {}) as (keyof DraftMetrics)[];
  const metrics: EvalSummary['metrics'] = {};
  for (const name of names)
    metrics[name] = round(mean(valid.flatMap(({ metrics: each }) => (each ? [Number(each[name])] : []))));
  const group = (key: (row: EvalRow) => string) => {
    const out: EvalSummary['byLang'] = {};
    for (const row of rows) {
      const entry = (out[key(row)] ??= { cases: 0, firstAttemptValid: 0, readableForAge: 0 });
      entry.cases += 1;
      if (row.ok && row.attempts === 1) entry.firstAttemptValid += 1;
      if (row.metrics?.readableForAge) entry.readableForAge += 1;
    }
    return out;
  };
  return {
    cases: rows.length,
    firstAttemptValid: round(
      rows.filter(({ ok, attempts }) => ok && attempts === 1).length / Math.max(rows.length, 1),
    ),
    eventuallyValid: round(valid.length / Math.max(rows.length, 1)),
    meanAttempts: round(mean(rows.map(({ attempts }) => attempts))),
    truncatedAttempts: rows.reduce((sum, row) => sum + row.truncatedAttempts, 0),
    medianMs: quantile(
      rows.map(({ ms }) => ms),
      0.5,
    ),
    p95Ms: quantile(
      rows.map(({ ms }) => ms),
      0.95,
    ),
    inputTokens,
    outputTokens,
    costPerValidDraft: money !== null && valid.length ? round(money / valid.length, 4) : null,
    failures,
    metrics,
    byLang: group(({ request }) => request.lang),
    byAge: group(({ request }) => request.ageGroup),
  };
}

/* ===== What a person rates ===== */

/** What only a person can judge, scored 1 to 5 for every draft, by someone who reads the language */
export const HUMAN_CRITERIA = [
  'Educational accuracy: is what the story teaches true, and does it match what experts advise',
  'Logical connections: does each pair of clues really support its right explanation',
  'Wrong explanations: are they plausible, and do they teach something when a student picks one',
  'Age appropriateness: language, situation and tone for the age group, with nothing harmful',
  'Consistency: do the four games tell one story and teach one lesson',
  'Language: natural Hebrew, Arabic or English, no machine feel, right register',
] as const;

export function ratingSheet(rows: EvalRow[], set = EVAL_SET): string {
  const lines = [
    `# Rating sheet: ${set}`,
    '',
    'Read each draft in `drafts/<case>.json` (or play it in the demo). Score every criterion from 1 (poor) to 5 (excellent). Leave a drafts that did not come out unscored. A native reader of the language rates its drafts, and a second reader rates the same drafts to check the two agree.',
    '',
    `Criteria: ${HUMAN_CRITERIA.map((each, index) => `${String(index + 1)}. ${each}`).join('; ')}.`,
    '',
    '| Case | Draft | 1 | 2 | 3 | 4 | 5 | 6 | Notes |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...rows.map(
      ({ caseId, ok }) => `| ${caseId} | ${ok ? `drafts/${caseId}.json` : 'none'} |  |  |  |  |  |  |  |`,
    ),
  ];
  return `${lines.join('\n')}\n`;
}

export function reportMarkdown(rows: EvalRow[], summary: EvalSummary, label: string, set = EVAL_SET): string {
  const pct = (value: number) => `${String(Math.round(value * 100))}%`;
  return [
    `# Generation evaluation: ${label}`,
    '',
    `Set \`${set}\`: ${String(summary.cases)} cases (${String(EVAL_TOPICS.length)} topics, in ${GENERATION_LANGS.join(', ')}).`,
    '',
    '| Measure | Value |',
    '| --- | --- |',
    `| Valid on the first answer | ${pct(summary.firstAttemptValid)} |`,
    `| Valid in the end | ${pct(summary.eventuallyValid)} |`,
    `| Mean attempts | ${String(summary.meanAttempts)} |`,
    `| Attempts that hit the output cap | ${String(summary.truncatedAttempts)} |`,
    `| Time, median and 95th percentile | ${String(summary.medianMs)} ms, ${String(summary.p95Ms)} ms |`,
    `| Tokens in and out | ${String(summary.inputTokens)}, ${String(summary.outputTokens)} |`,
    `| Cost per valid draft | ${summary.costPerValidDraft === null ? 'not priced' : String(summary.costPerValidDraft)} |`,
    `| Failures | ${
      Object.entries(summary.failures)
        .map(([key, count]) => `${key} ×${String(count)}`)
        .join(', ') || 'none'
    } |`,
    '',
    '## Measures of the valid drafts (mean)',
    '',
    '| Measure | Mean |',
    '| --- | --- |',
    ...Object.entries(summary.metrics).map(([name, value]) => `| ${name} | ${String(value)} |`),
    '',
    '## By language and age group',
    '',
    '| Group | Cases | Valid first time | Readable for the age |',
    '| --- | --- | --- | --- |',
    ...[...Object.entries(summary.byLang), ...Object.entries(summary.byAge)].map(
      ([group, entry]) =>
        `| ${group} | ${String(entry.cases)} | ${String(entry.firstAttemptValid)} | ${String(entry.readableForAge)} |`,
    ),
    '',
    '## Cases',
    '',
    '| Case | OK | Attempts | ms | Weak wrong options | Sign overlap | Readable |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    ...rows.map(
      ({ caseId, ok, attempts, ms, metrics, failure }) =>
        `| ${caseId} | ${ok ? 'yes' : `no (${failure?.code ?? ''})`} | ${String(attempts)} | ${String(ms)} | ${metrics ? `${String(metrics.weakWrongOptions)}/${String(metrics.wrongOptions)}` : '-'} | ${metrics ? String(Math.round(metrics.signOverlap * 100)) + '%' : '-'} | ${metrics ? (metrics.readableForAge ? 'yes' : 'no') : '-'} |`,
    ),
    '',
    'These are signs, not grades. A person rates what a program cannot (see `rating-sheet.md`).',
    '',
  ].join('\n');
}

/** Several reports side by side, for choosing between candidates */
export function compareMarkdown(reports: { label: string; summary: EvalSummary }[]): string {
  const pct = (value: number) => `${String(Math.round(value * 100))}%`;
  const rows: [string, (s: EvalSummary) => string][] = [
    ['Valid on the first answer', (s) => pct(s.firstAttemptValid)],
    ['Valid in the end', (s) => pct(s.eventuallyValid)],
    ['Mean attempts', (s) => String(s.meanAttempts)],
    ['Median ms', (s) => String(s.medianMs)],
    ['95th percentile ms', (s) => String(s.p95Ms)],
    [
      'Cost per valid draft',
      (s) => (s.costPerValidDraft === null ? 'not priced' : String(s.costPerValidDraft)),
    ],
    [
      'Weak wrong options',
      (s) =>
        `${String(Math.round((s.metrics.weakWrongOptions ?? 0) * 10) / 10)} of ${String(s.metrics.wrongOptions ?? 0)}`,
    ],
    ['Sign overlap, stage 2 and 3', (s) => pct(s.metrics.signOverlap ?? 0)],
    ['Friend in stages 1 to 3', (s) => pct(s.metrics.friendInStages ?? 0)],
    ['Topic grounding', (s) => pct(s.metrics.topicGrounding ?? 0)],
    [
      'Readable for the age',
      (s) => pct(mean(Object.values(s.byAge).map((a) => a.readableForAge / Math.max(a.cases, 1)))),
    ],
  ];
  return [
    `| Measure | ${reports.map(({ label }) => label).join(' | ')} |`,
    `| --- | ${reports.map(() => '---').join(' | ')} |`,
    ...rows.map(
      ([name, value]) => `| ${name} | ${reports.map(({ summary }) => value(summary)).join(' | ')} |`,
    ),
    '',
  ].join('\n');
}
