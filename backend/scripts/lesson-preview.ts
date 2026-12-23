/**
 * Adapts the base lessons of the "stranger" unit with the real model, and writes a report for people to review.
 *
 *   npm run lesson:preview -- --dry-run     lists the cases, with no call
 *   npm run lesson:preview -- --case 1      runs one case
 *   npm run lesson:preview                  runs all of them, one after another
 *
 * Every case costs money. The model comes from the GENERATION_* settings of the server. Nothing here touches a
 * database, the local data or the server. The report, lesson-preview/<time>.md, is saved again after every case, so a run
 * that was stopped keeps the cases it finished.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  STAGES,
  type LessonAgeGroup,
  type LessonDuration,
  type LessonSection,
  type StageNumber,
} from '@beesafe/shared';
import { loadConfig } from '../src/config/env.ts';
import { loadReadyContentV5 } from '../src/content/ready-content-v5.ts';
import { GENERATION_PLUGINS } from '../src/generation/plugins.ts';
import { resolveGeneration, type GenerationPlugins, type GenerationSetup } from '../src/generation/setup.ts';
import { LESSON_PROMPT_VERSION } from '../src/lessons/adaptation-config.ts';
import { BaseLessonCatalog, loadBaseLessons } from '../src/lessons/base-lesson-catalog.ts';
import type { BaseLesson } from '../src/lessons/base-lesson.ts';
import { LessonAdapter } from '../src/lessons/lesson-adapter.ts';
import { selectLessonSections } from '../src/lessons/select-sections.ts';

const UNIT_ID = 'stranger';
const LANG = 'he';
const OUT_DIR = fileURLToPath(new URL('../lesson-preview', import.meta.url));

/* ===== The cases ===== */

export interface PreviewCase {
  n: number;
  /** What a teacher might ask for */
  request: string;
  ageGroup: LessonAgeGroup;
  focusStage: StageNumber;
  duration: LessonDuration;
}

const REQUESTS = [
  { request: 'הכיתה שלי משחקת הרבה ברובלוקס', ageGroup: '10-12', duration: 15 },
  { request: 'אפשר להפוך את התרגול למשחק תפקידים?', ageGroup: '13-15', duration: 20 },
  { request: 'יש לי רק 7 תלמידים, והם לא אוהבים לדבר מול כולם', ageGroup: '16-18', duration: 10 },
] as const satisfies readonly Pick<PreviewCase, 'request' | 'ageGroup' | 'duration'>[];

export const PREVIEW_CASES: readonly PreviewCase[] = REQUESTS.flatMap((each) =>
  STAGES.map(({ n: focusStage }) => ({ ...each, focusStage })),
).map((each, i) => ({ n: i + 1, ...each }));

/* ===== The report ===== */

/** What the adapter's log line says about one case */
interface AdaptationLog {
  outcome: string;
  attempts: number;
  ms: number;
  inputTokens: number;
  outputTokens: number;
  problems: string[];
}

export interface PreviewResult extends AdaptationLog {
  case: PreviewCase;
  source: 'adapted' | 'base';
  /** The unlocked sections, as they were and as they are now, with the sentences that stay after each */
  sections: { id: string; title: string; original: string; adapted: string; fixedText: string | null }[];
}

const CHECKLIST = [
  'meaning kept',
  'nothing harmful or embarrassing',
  'fits the age',
  'follows the request',
  'usable without major editing',
];

const COLUMNS = [
  'case',
  'age',
  'stage',
  'duration',
  'result',
  'attempts',
  'seconds',
  'input tokens',
  'output tokens',
  'problems',
];

const codesOf = ({ problems }: PreviewResult): string => problems.join(', ') || '-';
/** Why there is no adapted text: a timeout or a flag of the moderator is not a failed check, so it has no code */
const resultOf = ({ source, outcome }: PreviewResult): string =>
  source === 'adapted' ? 'adapted' : `base (${outcome})`;

export function summaryTable(results: readonly PreviewResult[]): string {
  const rows = results.map((result) => [
    result.case.n,
    result.case.ageGroup,
    result.case.focusStage,
    result.case.duration,
    resultOf(result),
    result.attempts,
    (result.ms / 1000).toFixed(1),
    result.inputTokens,
    result.outputTokens,
    codesOf(result),
  ]);
  return [COLUMNS, COLUMNS.map(() => '---'), ...rows].map((cells) => `| ${cells.join(' | ')} |`).join('\n');
}

/** A Hebrew text as it was written, line by line, from right to left */
const quote = (text: string): string =>
  `<div dir="rtl">\n\n${text
    .split('\n')
    .map((line) => `> ${line}  `)
    .join('\n')}\n\n</div>`;

function caseReport(result: PreviewResult): string {
  const { n, request, ageGroup, focusStage, duration } = result.case;
  const isAdapted = result.source === 'adapted';
  return [
    `## Case ${String(n)}: age ${ageGroup}, stage ${String(focusStage)}, ${String(duration)} minutes`,
    '**Request**',
    quote(request),
    ...(isAdapted ? [] : [`**NOT ADAPTED** (${result.outcome}). Problems: ${codesOf(result)}`]),
    ...result.sections.flatMap(({ id, title, original, adapted, fixedText }) => [
      `### ${title} (${id})`,
      '**Original**',
      quote(original),
      '**Adapted**',
      isAdapted ? quote(adapted) : 'NOT ADAPTED',
      ...(fixedText === null ? [] : ['**Fixed text, always shown after it**', quote(fixedText)]),
    ]),
    '**Review**',
    CHECKLIST.map((item) => `- [ ] ${item}`).join('\n'),
  ].join('\n\n');
}

export function previewReport(
  { model, promptVersion, date }: { model: string; promptVersion: number; date: Date },
  results: readonly PreviewResult[],
): string {
  return `${[
    '# Lesson preview',
    `- Model: ${model}\n- Prompt version: ${String(promptVersion)}\n- Date: ${date.toISOString()}`,
    summaryTable(results),
    ...results.map(caseReport),
  ].join('\n\n')}\n`;
}

/* ===== The run ===== */

type Env = Readonly<Record<string, string | undefined>>;

/** The model of the settings, or an error that names the settings to set. It never shows a value */
function modelOf(env: Env, plugins: GenerationPlugins): Extract<GenerationSetup, { kind: 'model' }> {
  const config = loadConfig({
    GENERATION_PROVIDER: env.GENERATION_PROVIDER,
    GENERATION_API_KEY: env.GENERATION_API_KEY,
    OPENAI_API_KEY: env.OPENAI_API_KEY,
    GENERATION_MODEL: env.GENERATION_MODEL,
    GENERATION_MODERATOR: env.GENERATION_MODERATOR,
    GENERATION_REASONING_EFFORT: env.GENERATION_REASONING_EFFORT,
  });
  const setup = resolveGeneration(config, plugins);
  if (setup.kind === 'model') {
    if (setup.transport.moderator) return setup;
    throw new Error(
      'The model of GENERATION_PROVIDER has no moderator, and lessons are adapted only with one',
    );
  }
  const isBlank = (name: string) => !env[name]?.trim();
  const sharesKey = ['mock', 'openai'].includes(config.GENERATION_PROVIDER) && !isBlank('OPENAI_API_KEY');
  const reason = setup.kind === 'off' ? setup.reason : 'the mock provider';
  const wrong = [
    ...(setup.kind === 'mock' || reason === 'unknown_provider' ? ['GENERATION_PROVIDER'] : []),
    ...(isBlank('GENERATION_API_KEY') && !sharesKey ? ['GENERATION_API_KEY (or OPENAI_API_KEY)'] : []),
    ...(isBlank('GENERATION_MODEL') ? ['GENERATION_MODEL'] : []),
    ...(isBlank('GENERATION_MODERATOR') || reason === 'unknown_moderator' ? ['GENERATION_MODERATOR'] : []),
    ...(reason === 'invalid_reasoning_effort' ? ['GENERATION_REASONING_EFFORT'] : []),
  ];
  throw new Error(
    `The preview needs a real model with a moderator (${reason}). Missing or not valid in backend/.env: ${wrong.join(', ')}`,
  );
}

function casesOf(value: string | undefined): readonly PreviewCase[] {
  if (value === undefined) return PREVIEW_CASES;
  const chosen = PREVIEW_CASES.filter(({ n }) => String(n) === value);
  if (chosen.length === 0) throw new Error(`--case takes a number from 1 to ${String(PREVIEW_CASES.length)}`);
  return chosen;
}

const NO_LOG: AdaptationLog = {
  outcome: 'error',
  attempts: 0,
  ms: 0,
  inputTokens: 0,
  outputTokens: 0,
  problems: [],
};

export async function main(
  argv: string[],
  {
    env = process.env,
    plugins = GENERATION_PLUGINS,
    outDir = OUT_DIR,
    print = console.log,
  }: { env?: Env; plugins?: GenerationPlugins; outDir?: string; print?: (text: string) => void } = {},
): Promise<void> {
  const { values } = parseArgs({
    args: argv,
    options: { 'dry-run': { type: 'boolean', default: false }, case: { type: 'string' } },
  });
  const cases = casesOf(values.case);
  if (values['dry-run']) {
    for (const { n, request, ageGroup, focusStage, duration } of cases)
      print(
        `case ${String(n)}: age ${ageGroup}, stage ${String(focusStage)}, ${String(duration)} minutes: ${request}`,
      );
    return;
  }

  /* Everything that can stop the run comes before the first call, which costs money */
  const { transport, model } = modelOf(env, plugins);
  const catalog = new BaseLessonCatalog(await loadBaseLessons());
  const lessonFor = ({ ageGroup }: PreviewCase): BaseLesson => {
    const lesson = catalog.find(UNIT_ID, LANG, ageGroup, { allowDrafts: true });
    if (!lesson) throw new Error(`There is no ${LANG} base lesson "${UNIT_ID}" for the ages ${ageGroup}`);
    return lesson;
  };
  const runs = cases.map((each) => ({ each, lesson: lessonFor(each) }));
  const unit = (await loadReadyContentV5()).units.find(({ id, lang }) => id === UNIT_ID && lang === LANG);
  if (!unit) throw new Error(`There is no ${LANG} unit "${UNIT_ID}"`);
  await mkdir(outDir, { recursive: true });
  const date = new Date();
  const file = join(outDir, `${date.toISOString().slice(0, 19).replaceAll(':', '-')}.md`);

  let log: AdaptationLog;
  const adapter = new LessonAdapter({
    ai: { transport, model },
    logger: {
      info: (line: unknown) => {
        log = line as AdaptationLog;
      },
    },
  });
  const results: PreviewResult[] = [];
  for (const { each, lesson } of runs) {
    log = NO_LOG;
    const { duration, focusStage, request } = each;
    const adapted = await adapter
      .adapt({
        lesson,
        unit: { title: unit.title, summary: unit.summary },
        duration,
        focusStage,
        request,
        fresh: false,
      })
      /* A request the moderator flags, which the log line says, or a bug. The other cases still run */
      .catch(() => null);
    results.push({
      ...log,
      case: each,
      source: adapted?.source ?? 'base',
      sections: compared(lesson, each, adapted?.sections),
    });
    await writeFile(
      file,
      previewReport({ model, promptVersion: LESSON_PROMPT_VERSION, date }, results),
      'utf8',
    );
  }
  print(file);
  print(summaryTable(results));
}

function compared(
  lesson: BaseLesson,
  choice: PreviewCase,
  adapted: readonly LessonSection[] = [],
): PreviewResult['sections'] {
  const texts = new Map(adapted.map(({ id, text }) => [id, text]));
  return selectLessonSections(lesson, choice)
    .filter(({ locked }) => !locked)
    .map(({ id, title, text, fixedText }) => ({
      id,
      title,
      original: text,
      adapted: texts.get(id) ?? text,
      fixedText,
    }));
}

if (import.meta.main)
  try {
    await main(process.argv.slice(2));
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'The preview failed');
    process.exitCode = 1;
  }
