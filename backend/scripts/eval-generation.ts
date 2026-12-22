/**
 * Runs the generation evaluation (src/generation/evaluation.ts) and writes its report.
 *
 *   node scripts/eval-generation.ts --provider mock --out eval-runs/mock
 *   node scripts/eval-generation.ts --compare eval-runs/a/report.json eval-runs/b/report.json
 *
 * The mock is free. Selecting a real provider explicitly uses the server-side generation settings and can incur charges.
 * The output folder holds `report.json`, `report.md`, `rating-sheet.md` and one draft per case in `drafts/`.
 * Nothing here touches the database, the server or Supabase.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { loadConfig } from '../src/config/env.ts';
import {
  EVAL_SET,
  compareMarkdown,
  ratingSheet,
  reportMarkdown,
  runEvaluation,
  summarize,
  type EvalRow,
  type EvalSummary,
  type Pricing,
} from '../src/generation/evaluation.ts';
import { GENERATION_PLUGINS } from '../src/generation/plugins.ts';
import { describeGeneration, resolveGeneration } from '../src/generation/setup.ts';

interface SavedReport {
  set: string;
  label: string;
  summary: EvalSummary;
  rows: Omit<EvalRow, 'draft'>[];
}

export async function main(argv: string[]): Promise<void> {
  const { values } = parseArgs({
    args: argv,
    options: {
      provider: { type: 'string', default: 'mock' },
      out: { type: 'string' },
      label: { type: 'string' },
      compare: { type: 'boolean', default: false },
      'input-price': { type: 'string', default: '0' },
      'output-price': { type: 'string', default: '0' },
    },
    allowPositionals: true,
  });
  if (values.compare) {
    const files = argv.filter((arg) => arg.endsWith('.json'));
    const reports = await Promise.all(
      files.map(async (file) => JSON.parse(await readFile(file, 'utf8')) as SavedReport),
    );
    console.log(compareMarkdown(reports.map(({ label, summary }) => ({ label, summary }))));
    return;
  }
  const name = values.provider;
  const setup = resolveGeneration(
    loadConfig({
      GENERATION_PROVIDER: name,
      GENERATION_API_KEY: process.env.GENERATION_API_KEY,
      OPENAI_API_KEY: process.env.OPENAI_API_KEY,
      GENERATION_MODEL: process.env.GENERATION_MODEL,
      GENERATION_MODERATOR: process.env.GENERATION_MODERATOR,
      GENERATION_REASONING_EFFORT: process.env.GENERATION_REASONING_EFFORT,
    }),
    GENERATION_PLUGINS,
  );
  if (setup.kind === 'off') throw new Error(describeGeneration(setup));
  const out = values.out ?? join('eval-runs', name);
  const label = values.label ?? (setup.kind === 'model' ? setup.model : name);
  const pricing: Pricing = {
    inputPerMillion: Number(values['input-price']),
    outputPerMillion: Number(values['output-price']),
  };
  const rows = await runEvaluation({
    provider: setup.provider,
    ...(setup.kind === 'model' && {
      service: { moderator: setup.moderator },
    }),
  });
  const summary = summarize(rows, pricing);
  await mkdir(join(out, 'drafts'), { recursive: true });
  for (const { caseId, draft } of rows)
    if (draft) await writeFile(join(out, 'drafts', `${caseId}.json`), `${JSON.stringify(draft, null, 2)}\n`);
  const saved: SavedReport = {
    set: EVAL_SET,
    label,
    summary,
    rows: rows.map(({ draft: _draft, ...row }) => row),
  };
  await writeFile(join(out, 'report.json'), `${JSON.stringify(saved, null, 2)}\n`);
  await writeFile(join(out, 'report.md'), reportMarkdown(rows, summary, label));
  await writeFile(join(out, 'rating-sheet.md'), ratingSheet(rows));
  console.log(reportMarkdown(rows, summary, label));
  console.log(`Wrote ${out}`);
}

if (import.meta.main) await main(process.argv.slice(2));
