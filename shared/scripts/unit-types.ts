// Writes the TypeScript types of a unit from the unit template's schema: shared/src/unit/unit.generated.ts.
// Run: npm run generate. A test fails when the file is out of date, so the types never drift from the schema.
import { fileURLToPath } from 'node:url';
import { compile } from 'json-schema-to-typescript';
import * as prettier from 'prettier';
import { unitSchema } from '../src/unit/schema.ts';

export const TYPES_FILE = fileURLToPath(new URL('../src/unit/unit.generated.ts', import.meta.url));

type GeneratorSchema = Parameters<typeof compile>[0];

/* The schema as the generator needs it. Its Hebrew title would become the interface's name, so the name is given
   instead, and `mine`, which the schema leaves without a type (any value), becomes `unknown` and not an object */
function forGenerator(): GeneratorSchema {
  const { title: _title, ...schema } = structuredClone(unitSchema) as GeneratorSchema;
  const mine = schema.properties?.mine;
  if (mine) mine.tsType = 'unknown';
  return schema;
}

export async function renderUnitTypes(): Promise<string> {
  const types = await compile(forGenerator(), 'Unit', {
    bannerComment: `// Generated from shared/src/unit/schema.ts by npm run generate. Do not edit: a test fails when this
// file is out of date.`,
    additionalProperties: false,
    unknownAny: true,
    // A list may be longer than its minimum, so a list is an array and not a tuple of that many items
    ignoreMinAndMaxItems: true,
    strictIndexSignatures: true,
    format: false,
  });
  const options = await prettier.resolveConfig(TYPES_FILE);
  return prettier.format(types, { ...options, filepath: TYPES_FILE });
}
