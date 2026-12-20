/**
 * Runs the generation evaluation (src/generation/evaluation.ts) and writes its report.
 *
 *   node scripts/eval-generation.ts --provider mock --out eval-runs/mock
 *   node scripts/eval-generation.ts --compare eval-runs/a/report.json eval-runs/b/report.json
 *
 * Only the mock provider exists until step 10b, so this costs nothing. A real provider is one more name here, and nothing in the
 * set or the measures changes. The output folder holds `report.json`, `report.md`, `rating-sheet.md` and one draft per case in
 * `drafts/`. Nothing here touches the database, the server or Supabase.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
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
import { MockGenerationProvider } from '../src/generation/mock-provider.ts';
import type { GenerationProvider } from '../src/generation/provider.ts';

interface SavedReport {
  set: string;
  label: string;
  summary: EvalSummary;
  rows: Omit<EvalRow, 'draft'>[];
}

const PROVIDERS: Record<string, () => GenerationProvider> = { mock: () => new MockGenerationProvider() };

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
  const make = PROVIDERS[name];
  if (!make)
    throw new Error(
      `No provider "${name}". Only ${Object.keys(PROVIDERS).join(', ')} exists until step 10b connects a real one`,
    );
  const out = values.out ?? join('eval-runs', name);
  const label = values.label ?? name;
  const pricing: Pricing = {
    inputPerMillion: Number(values['input-price']),
    outputPerMillion: Number(values['output-price']),
  };
  const rows = await runEvaluation({ provider: make() });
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
