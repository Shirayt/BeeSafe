// Writes docs/unit-template.md (at the repository root) from the unit template's schema (shared/src/unit/schema.ts).
// Run: npm run generate. A test fails when the file is out of date, so the docs never drift from the schema.
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';
import { fields, type SchemaField } from '../src/json-schema/fields.ts';
import type { SchemaNode } from '../src/json-schema/schema-node.ts';
import { unitSchema, VERSION } from '../src/unit/schema.ts';

export const DOCS_FILE = fileURLToPath(new URL('../../docs/unit-template.md', import.meta.url));

const code = (value: unknown): string => `\`${typeof value === 'string' ? value : JSON.stringify(value)}\``;
const cell = (text: string): string => text.replace(/\|/g, '\\|');

/* What the schema says about one field, in words */
function limitsOf(schema: SchemaNode, parent: SchemaNode | undefined, name: string): string {
  const limits: string[] = [];
  if (schema.type === 'array') {
    if (schema.minItems !== undefined && schema.minItems === schema.maxItems)
      limits.push(`exactly ${String(schema.minItems)}`);
    else {
      if (schema.minItems) limits.push(`at least ${String(schema.minItems)}`);
      if (schema.maxItems !== undefined) limits.push(`at most ${String(schema.maxItems)}`);
    }
    for (const rule of schema.allOf ?? [])
      for (const [key, condition] of Object.entries(rule.contains?.properties ?? {}))
        limits.push(`at least ${String(rule.minContains)} with ${code(key)} = ${code(condition.const)}`);
    if (schema['x-maxUsed'] !== undefined)
      limits.push(`the game uses the first ${String(schema['x-maxUsed'])}`);
    if (schema['x-recommended'] !== undefined) limits.push(`recommended: ${String(schema['x-recommended'])}`);
  }
  if (schema.maxLength !== undefined) limits.push(`up to ${String(schema.maxLength)} characters`);
  if (schema.enum) limits.push(`one of ${schema.enum.map(code).join(', ')}`);
  if (schema.const !== undefined) limits.push(`must be ${code(schema.const)}`);
  if (schema.type === 'boolean') limits.push('`true` or `false`');
  if (schema.type === 'integer' && schema.const === undefined) limits.push('a whole number');
  for (const [property, of] of Object.entries(parent?.['x-substringOf'] ?? {}))
    if (property === name) limits.push(`must appear in ${code(of)}`);
  return limits.join('; ');
}

/* Required, optional, or required only when another field has a value (if/then) */
function requiredOf(field: SchemaField, parent: SchemaNode | undefined, name: string): string {
  if (field.schema.readOnly) return 'set by the site';
  if (field.required) return 'yes';
  if (parent?.then?.required?.includes(name)) {
    const [condition] = Object.entries(parent.if?.properties ?? {});
    if (condition) return `when ${code(condition[0])} is ${code(condition[1].const)}`;
  }
  return '';
}

export async function renderDocs(): Promise<string> {
  const all = fields(unitSchema);
  const asked = new Set(
    fields(unitSchema, (s) => !s.readOnly && s['x-askClaude'] !== false).map((field) => field.path),
  );
  const schemaOf = new Map<string, SchemaNode>([
    ['', unitSchema],
    ...all.map((f) => [f.path, f.schema] as const),
  ]);
  const rows: string[] = [];
  for (const field of all) {
    const { path, schema } = field;
    /* An item of a list is described by the list's row, unless it is a text with a limit of its own */
    if (path.endsWith('[]') && (schema.type === 'object' || schema.maxLength === undefined)) continue;
    /* 's1.clues[].title' is in 's1.clues[]', and 's5.skills[]' is in 's5.skills' */
    const parentPath = path.endsWith('[]')
      ? path.slice(0, -2)
      : path.slice(0, Math.max(path.lastIndexOf('.'), 0));
    const name = path.slice(path.lastIndexOf('.') + 1);
    const parent = schemaOf.get(parentPath);
    const claude = schema.readOnly ? '' : asked.has(path) ? 'yes' : 'no';
    rows.push(
      `| ${code(path)} | ${requiredOf(field, parent, name)} | ${cell(limitsOf(schema, parent, name))} | ${claude} | ${cell(schema.description ?? '')} |`,
    );
  }
  const markdown = `<!-- Generated from shared/src/unit/schema.ts by npm run generate. Do not edit: npm test fails when this file is out of date. -->

# The unit template, version ${String(VERSION)}

Every unit except "stranger" is written in this template, so any topic plays in all five stages. The template is a JSON Schema in \`shared/src/unit/schema.ts\`; this page lists its fields in order. The demo units \`bully\`, \`share\` and \`feed\` in \`legacy/js/content/he/units.js\` are full examples.

- **Required**: without it the unit is not valid, and \`problems()\` (\`@beesafe/shared\`) says where. "Set by the site" fields are filled in by the site, not by whoever writes the unit.
- **Optional**: when it is missing, the game shows a general text from the stage's content file (\`otherUnits\`).
- **Limits**: a list can be longer than the number the game uses; the game takes the first items. A text longer than its character limit is an error, because it would be cut or leave its box.
- **Claude**: whether the unit creation page asks Claude to write the field. "no" means the general text is used.
- A field the template does not have is an error, because it is most likely a misspelled field name.

To change the template, raise \`VERSION\` in \`shared/src/unit/schema.ts\`, add a step to \`shared/src/unit/migrations.ts\` that converts a unit from the previous version, then run \`npm run generate\` and \`npm run check\`. Until the old site is gone, make the same change in \`legacy/js/shared/unit-template.js\`; the parity tests fail while the two differ.

| Field | Required | Limits | Claude | What it is |
| --- | --- | --- | --- | --- |
${rows.join('\n')}
`;
  const options = await prettier.resolveConfig(DOCS_FILE);
  return prettier.format(markdown, { ...options, filepath: DOCS_FILE });
}
