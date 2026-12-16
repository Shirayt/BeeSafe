/**
 * The numbers the games use, read from the template so they are written once.
 * A list's range is [the minimum, how many the game uses]. maxLength: `action` = a bubble in stage 4,
 * `pairSide` = a side of a card in stage 5, `skill` = a box on the certificate.
 */
import { fieldAt } from '../json-schema/fields.ts';
import type { SchemaNode } from '../json-schema/schema-node.ts';
import { deepFreeze } from '../records.ts';
import { unitSchema } from './schema.ts';

const field = (path: string): SchemaNode => fieldAt(unitSchema, path);

function defined(value: number | undefined, what: string): number {
  if (value === undefined) throw new Error(`The unit template has no ${what}`);
  return value;
}

const range = (path: string): readonly [number, number] => [
  field(path).minItems ?? 0,
  defined(field(path)['x-maxUsed'], `x-maxUsed at ${path}`),
];

/* How many messages of a group stage 2 needs at least: true = red flags, false = safe messages */
function flaggedAtLeast(flag: boolean): number {
  const rule = field('s2.messages').allOf?.find((r) => r.contains?.properties?.flag?.const === flag);
  return defined(rule?.minContains, `minContains for flag ${String(flag)} at s2.messages`);
}

export const LIMITS = deepFreeze({
  clues: range('s1.clues'),
  messages: range('s2.messages'),
  redFlags: flaggedAtLeast(true),
  safeMessages: flaggedAtLeast(false),
  warnings: range('s3.warnings'),
  tricky: range('s3.tricky'),
  helpful: range('s4.helpful'),
  harmful: range('s4.harmful'),
  pairs: range('s5.pairs'),
  captions: defined(field('s3.story.captions').minItems, 'minItems at s3.story.captions'),
  skills: defined(field('s5.skills').minItems, 'minItems at s5.skills'),
  maxLength: {
    action: defined(field('s4.helpful[].text').maxLength, 'maxLength at s4.helpful[].text'),
    pairSide: defined(field('s5.pairs[].situation').maxLength, 'maxLength at s5.pairs[].situation'),
    skill: defined(field('s5.skills[]').maxLength, 'maxLength at s5.skills[]'),
  },
} as const);
