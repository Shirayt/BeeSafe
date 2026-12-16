// Writes every file generated from the unit template: the docs and the unit types. Run: npm run generate
import { writeFileSync } from 'node:fs';
import { DOCS_FILE, renderDocs } from './unit-docs.ts';
import { renderUnitTypes, TYPES_FILE } from './unit-types.ts';

for (const [file, render] of [
  [DOCS_FILE, renderDocs],
  [TYPES_FILE, renderUnitTypes],
] as const) {
  writeFileSync(file, await render());
  console.log(`Wrote ${file}`);
}
