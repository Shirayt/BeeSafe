/**
 * The part of JSON Schema (draft 2020-12) that the unit template uses, as a type, so a schema written in
 * TypeScript is checked as it is written. validator.ts runs Ajv in strict mode, which also refuses any keyword
 * that is not here.
 *
 * The template's own keywords, which JSON Schema does not have:
 * - `x-maxUsed`: how many items of a list the game uses (more are allowed; the game takes the first ones)
 * - `x-recommended`: how many items to ask Claude for and to write in a new unit
 * - `x-askClaude: false`: Claude is not asked to write the field; without it the game shows a general text
 * - `x-substringOf`: `{ words: 'text' }` = the text in `words` must appear in `text`
 */
export interface SchemaNode {
  $schema?: string;
  title?: string;
  description?: string;

  type?: 'object' | 'array' | 'string' | 'boolean' | 'integer';
  enum?: readonly (string | number)[];
  const?: string | number | boolean;

  properties?: Readonly<Record<string, SchemaNode>>;
  required?: readonly string[];
  additionalProperties?: false;

  items?: SchemaNode;
  minItems?: number;
  maxItems?: number;
  contains?: SchemaNode;
  minContains?: number;

  maxLength?: number;
  pattern?: string;

  allOf?: readonly SchemaNode[];
  if?: SchemaNode;
  then?: SchemaNode;

  /** A field the site fills, not whoever writes the unit */
  readOnly?: boolean;

  'x-maxUsed'?: number;
  'x-recommended'?: number;
  'x-askClaude'?: false;
  'x-substringOf'?: Readonly<Record<string, string>>;
}

/** The keywords of the template's own, which Ajv must know about (validator.ts) */
export const ANNOTATION_KEYWORDS = ['x-maxUsed', 'x-recommended', 'x-askClaude'] as const;
export const SUBSTRING_KEYWORD = 'x-substringOf';
