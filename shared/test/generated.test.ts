// The files generated from the unit template must match it. When one of these fails, run npm run generate.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { DOCS_FILE, renderDocs } from '../scripts/unit-docs.ts';
import { renderUnitTypes, TYPES_FILE } from '../scripts/unit-types.ts';

test('docs/unit-template.md is up to date', async () => {
  expect(readFileSync(DOCS_FILE, 'utf8')).toBe(await renderDocs());
});

test('src/unit/unit.generated.ts is up to date', async () => {
  expect(readFileSync(TYPES_FILE, 'utf8')).toBe(await renderUnitTypes());
});
