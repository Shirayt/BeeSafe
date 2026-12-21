/**
 * npm run queenb:benchmark -w backend: the token benchmark of QueenB's chat (test/queenb/optimizer/benchmark.ts),
 * printed by language, for the questions written with the keyword lists and for those written apart from them
 * (independent-cases.ts), and then the AI calls the direct answers save (test/queenb/answers/pipeline.ts). Estimated
 * tokens, on a memory store with the ready-made content; no AI is called.
 */
import {
  CASES,
  essentialProblems,
  isCorrect,
  runBenchmark,
  summarize,
  type BenchResult,
} from '../test/queenb/optimizer/benchmark.ts';
import {
  ARABIC_HELD_OUT,
  ARABIC_HELD_OUT_2,
  ARABIC_INDEPENDENT,
  HEBREW_HELD_OUT,
  HEBREW_HELD_OUT_2,
  HEBREW_INDEPENDENT,
} from '../test/queenb/optimizer/independent-cases.ts';
import {
  pipelineCases,
  runPipeline,
  summarizePipeline,
  wrongDirect,
} from '../test/queenb/answers/pipeline.ts';

const percent = (value: number) => `${(value * 100).toFixed(1)}%`;

function report(title: string, results: readonly BenchResult[]) {
  console.log(`\n===== ${title} =====`);
  console.table(
    summarize(results)
      .filter((each) => each.cases > 0)
      .map((each) => ({
        language: each.lang,
        questions: each.cases,
        'intent right': `${String(each.correct)}/${String(each.cases)} (${percent(each.correct / each.cases)})`,
        'essential context': `${String(each.essentialOk)}/${String(each.cases)}`,
        'baseline (avg)': each.baseline,
        'optimized (avg)': each.optimized,
        saving: percent(each.savings),
        'JSON + last 2': percent(each.jsonLastTwoSavings),
        'all lines + last 2': percent(each.allLinesSavings),
        'all lines show items to answer-seeking': each.allLinesShowItems,
        'largest context + history': each.maxContextAndHistory,
        dropped: each.dropped,
      })),
  );
  /* What each intent was given for wrongly (false positive) and missed (false negative) */
  const errors = new Map<string, { fp: number; fn: number }>();
  for (const result of results.filter((each) => !isCorrect(each))) {
    const given = errors.get(result.prompt.intent) ?? { fp: 0, fn: 0 };
    errors.set(result.prompt.intent, { ...given, fp: given.fp + 1 });
    const expected = errors.get(result.case.intent) ?? { fp: 0, fn: 0 };
    errors.set(result.case.intent, { ...expected, fn: expected.fn + 1 });
  }
  if (errors.size)
    console.table(
      [...errors].map(([intent, { fp, fn }]) => ({ intent, 'false positives': fp, 'false negatives': fn })),
    );
  for (const result of results) {
    const problems = essentialProblems(result);
    if (!isCorrect(result) || problems.length)
      console.log(
        `  ${result.case.lang} "${result.case.message}": expected ${result.case.intent}, got ${result.prompt.intent}${problems.length ? ` · ${problems.join(', ')}` : ''}`,
      );
  }
}

report('Written with the keyword lists', await runBenchmark(CASES));
report(
  'Written apart from them (the fixes were made for these)',
  await runBenchmark([...HEBREW_INDEPENDENT, ...ARABIC_INDEPENDENT]),
);
report(
  'Held out 1 (the last fixes were made for its failures)',
  await runBenchmark([...HEBREW_HELD_OUT, ...ARABIC_HELD_OUT]),
);
report(
  'Held out 2: written before these fixes were run on it',
  await runBenchmark([...HEBREW_HELD_OUT_2, ...ARABIC_HELD_OUT_2]),
);

/* The whole chat, before the direct answers and after them, over all the questions above and the direct ones */
const pipeline = await runPipeline(pipelineCases());
const table = (title: string, results: typeof pipeline) => {
  console.log(`\n===== AI calls: before and after the direct answers (${title}) =====`);
  console.table(
    summarizePipeline(results).map((each) => ({
      language: each.lang,
      questions: each.questions,
      'AI calls before': each.aiBefore,
      'AI calls after': each.aiAfter,
      avoided: percent(each.avoided),
      'server direct': each.direct,
      'new local answers': each.localNew,
      'wrong direct': each.wrong,
      'labelled covered': each.wanted ? `${String(each.covered)}/${String(each.wanted)}` : '-',
      'input tokens: all to AI, whole context': each.naiveInput,
      'input tokens before': each.inputBefore,
      'input tokens after': each.inputAfter,
      'input saved': percent(1 - each.inputAfter / each.inputBefore),
      'with output budget before': each.totalBefore,
      'with output budget after': each.totalAfter,
      'total saved': percent(1 - each.totalAfter / each.totalBefore),
    })),
  );
};
table('every set', pipeline);
/* The questions written before the direct answers, for the token benchmark: what a child asks, not what they answer */
table(
  'the token benchmark sets only',
  pipeline.filter((result) => result.case.direct === undefined),
);
table(
  'the natural set (looked at while the matching was written)',
  pipeline.filter((result) => result.case.set === 'natural'),
);
table(
  'the natural held-out set (run once)',
  pipeline.filter((result) => result.case.set === 'natural held out'),
);
for (const result of pipeline) {
  const wrong = wrongDirect(result);
  if (wrong) console.log(`  WRONG ${result.case.lang} "${result.case.message}": ${wrong}`);
}
