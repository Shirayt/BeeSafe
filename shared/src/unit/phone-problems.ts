/**
 * What is wrong in stage 1 (s1) beyond what the schema says: the rules between its fields, which JSON Schema cannot
 * say. problems() adds them to the schema's. Each check reads the unit defensively, since it runs on a unit that may
 * also break the schema.
 *
 * - every ID of a clue or a decoy has the shape PHONE_ID and is the only one among them, so a saved board finds the
 *   same item in every version and language
 * - a link's `a` and `b` name clues the game uses (the first LIMITS.clues[1]); a link joins two different clues, no
 *   two links join the same two, and each link's answer and wrong explanations are all different
 * - with links, every clue the game uses is in a link: a clue that links to nothing would be a decoy
 */
import { isRecord } from '../records.ts';
import { LIMITS } from './limits.ts';
import { PHONE_ID } from './schema.ts';

export interface PhoneProblemParams {
  'bad-id': Record<string, never>;
  'duplicate-id': { id: string };
  'unknown-clue': { id: string };
  'clue-not-linked': { id: string };
  'self-link': Record<string, never>;
  'duplicate-link': Record<string, never>;
  'duplicate-option': Record<string, never>;
}

export type PhoneProblemCode = keyof PhoneProblemParams;

export type PhoneProblem = {
  [Code in PhoneProblemCode]: { path: string; code: Code; params: PhoneProblemParams[Code] };
}[PhoneProblemCode];

const records = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.map((item) => (isRecord(item) ? item : {})) : [];
const stringOf = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);
/* Two explanations are the same when they differ only in spaces or in case */
const normal = (value: string): string => value.trim().replace(/\s+/g, ' ').toLocaleLowerCase();

/** The ID of each item: its own, or `prefix` and its place (c0, c1… for the clues, d0, d1… for the decoys) */
export const phoneIds = (items: readonly { id?: string | undefined }[], prefix: 'c' | 'd'): string[] =>
  items.map((item, i) => item.id ?? `${prefix}${String(i)}`);

/** The problems of s1 between its fields; none when the unit has no s1 */
export function phoneProblems(unit: Record<string, unknown>): PhoneProblem[] {
  const s1 = isRecord(unit.s1) ? unit.s1 : undefined;
  if (!s1) return [];
  const found: PhoneProblem[] = [];

  /* The IDs' shape, and that each is the only one among the clues and the decoys */
  const seen = new Set<string>();
  for (const field of ['clues', 'decoys'] as const)
    records(s1[field]).forEach((item, i) => {
      const id = stringOf(item.id);
      if (id === undefined) return;
      const at = `s1.${field}.${String(i)}.id`;
      if (!PHONE_ID.test(id)) found.push({ path: at, code: 'bad-id', params: {} });
      else if (seen.has(id)) found.push({ path: at, code: 'duplicate-id', params: { id } });
      seen.add(id);
    });

  if (s1.links === undefined) return found;
  const used = phoneIds(
    records(s1.clues)
      .slice(0, LIMITS.clues[1])
      .map((clue) => ({ id: stringOf(clue.id) })),
    'c',
  );
  const usedIds = new Set(used);
  const linked = new Set<string>();
  const pairs = new Set<string>();
  records(s1.links).forEach((link, l) => {
    const linkPath = `s1.links.${String(l)}`;
    const a = stringOf(link.a);
    const b = stringOf(link.b);
    for (const [end, id] of [
      ['a', a],
      ['b', b],
    ] as const) {
      if (id === undefined) continue;
      if (usedIds.has(id)) linked.add(id);
      else found.push({ path: `${linkPath}.${end}`, code: 'unknown-clue', params: { id } });
    }
    if (a !== undefined && b !== undefined) {
      const pair = [a, b].sort().join('\n');
      if (a === b) found.push({ path: linkPath, code: 'self-link', params: {} });
      else if (pairs.has(pair)) found.push({ path: linkPath, code: 'duplicate-link', params: {} });
      pairs.add(pair);
    }
    const options = [link.answer, ...(Array.isArray(link.wrong) ? (link.wrong as unknown[]) : [])].filter(
      (option): option is string => typeof option === 'string',
    );
    if (new Set(options.map(normal)).size < options.length)
      found.push({ path: `${linkPath}.wrong`, code: 'duplicate-option', params: {} });
  });
  used.forEach((id, i) => {
    if (!linked.has(id))
      found.push({ path: `s1.clues.${String(i)}`, code: 'clue-not-linked', params: { id } });
  });
  return found;
}
