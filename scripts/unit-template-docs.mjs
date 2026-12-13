// Writes docs/unit-template.md from the unit template's schema (js/shared/unit-template.js).
// Run: npm run docs. The tests fail when the file is out of date, so the docs never drift from the schema.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';
import { I18N_SCRIPTS, browserGlobals, loadBrowserScripts } from './load-browser-scripts.mjs';

export const DOCS_FILE = fileURLToPath(new URL('../docs/unit-template.md', import.meta.url));

const code = (value) => `\`${typeof value === 'string' ? value : JSON.stringify(value)}\``;
const cell = (text) => String(text).replace(/\|/g, '\\|');

/* What the schema says about one field, in words */
function limitsOf(schema, parent, name) {
  const limits = [];
  if (schema.type === 'array') {
    if (schema.minItems !== undefined && schema.minItems === schema.maxItems)
      limits.push(`exactly ${schema.minItems}`);
    else {
      if (schema.minItems) limits.push(`at least ${schema.minItems}`);
      if (schema.maxItems !== undefined) limits.push(`at most ${schema.maxItems}`);
    }
    for (const rule of schema.allOf ?? [])
      for (const [key, condition] of Object.entries(rule.contains?.properties ?? {}))
        limits.push(`at least ${rule.minContains} with ${code(key)} = ${code(condition.const)}`);
    if (schema['x-maxUsed'] !== undefined) limits.push(`the game uses the first ${schema['x-maxUsed']}`);
    if (schema['x-recommended'] !== undefined) limits.push(`recommended: ${schema['x-recommended']}`);
  }
  if (schema.maxLength !== undefined) limits.push(`up to ${schema.maxLength} characters`);
  if (schema.enum) limits.push(`one of ${schema.enum.map(code).join(', ')}`);
  if (schema.const !== undefined) limits.push(`must be ${code(schema.const)}`);
  if (schema.type === 'boolean') limits.push('`true` or `false`');
  if (schema.type === 'integer' && schema.const === undefined) limits.push('a whole number');
  for (const [property, of] of Object.entries(parent?.['x-substringOf'] ?? {}))
    if (property === name) limits.push(`must appear in ${code(of)}`);
  return limits.join('; ');
}

/* Required, optional, or required only when another field has a value (if/then) */
function requiredOf(field, parent, name) {
  if (field.schema.readOnly) return 'set by the site';
  if (field.required) return 'yes';
  if (parent?.then?.required?.includes(name)) {
    const [[key, condition]] = Object.entries(parent.if.properties);
    return `when ${code(key)} is ${code(condition.const)}`;
  }
  return '';
}

export async function renderDocs() {
  /* the template builds its stage parts from the stage list in js/content/he/units.js */
  const { UnitTemplate, JsonSchema } = loadBrowserScripts(
    [...I18N_SCRIPTS, 'js/content/he/units.js', 'js/shared/json-schema.js', 'js/shared/unit-template.js'],
    browserGlobals(),
  );
  const { schema, VERSION } = UnitTemplate;
  const asked = new Set(
    JsonSchema.fields(schema, (s) => !s.readOnly && s['x-askClaude'] !== false).map((f) => f.path),
  );
  const schemaOf = new Map([['', schema], ...JsonSchema.fields(schema).map((f) => [f.path, f.schema])]);
  const rows = [];
  for (const field of JsonSchema.fields(schema)) {
    const { path, schema: s } = field;
    /* an item of a list is described by the list's row, unless it is a text with a limit of its own */
    if (path.endsWith('[]') && (s.type === 'object' || s.maxLength === undefined)) continue;
    /* 's1.clues[].title' is in 's1.clues[]', and 's5.skills[]' is in 's5.skills' */
    const parentPath = path.endsWith('[]')
      ? path.slice(0, -2)
      : path.slice(0, Math.max(path.lastIndexOf('.'), 0));
    const name = path.slice(path.lastIndexOf('.') + 1);
    const parent = schemaOf.get(parentPath);
    rows.push(
      `| ${code(path)} | ${requiredOf(field, parent, name)} | ${cell(limitsOf(s, parent, name))} | ${
        s.readOnly ? '' : asked.has(path) ? 'yes' : 'no'
      } | ${cell(s.description ?? '')} |`,
    );
  }
  const markdown = `<!-- Generated from js/shared/unit-template.js by npm run docs. Do not edit: npm test fails when this file is out of date. -->

# The unit template, version ${VERSION}

Every unit except "stranger" is written in this template, so any topic plays in all five stages. The template is a JSON Schema in \`js/shared/unit-template.js\`; this page lists its fields in order. The demo units \`bully\`, \`share\` and \`feed\` in \`js/content/he/units.js\` are full examples.

- **Required**: without it the unit is not valid, and \`SQU.problems\` says where. "Set by the site" fields are filled in by the site, not by whoever writes the unit.
- **Optional**: when it is missing, the game shows a general text from the stage's content file (\`otherUnits\`).
- **Limits**: a list can be longer than the number the game uses; the game takes the first items. A text longer than its character limit is an error, because it would be cut or leave its box.
- **Claude**: whether the unit creation page asks Claude to write the field. "no" means the general text is used.
- A field the template does not have is an error, because it is most likely a misspelled field name.

To change the template, raise \`VERSION\` in \`js/shared/unit-template.js\`, add a step to \`migrations\` that converts a unit from the previous version, then run \`npm run docs\` and \`npm run check\`.

| Field | Required | Limits | Claude | What it is |
| --- | --- | --- | --- | --- |
${rows.join('\n')}
`;
  const options = await prettier.resolveConfig(DOCS_FILE);
  return prettier.format(markdown, { ...options, filepath: DOCS_FILE });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(DOCS_FILE, await renderDocs());
  console.log(`Wrote ${DOCS_FILE}`);
}
