/**
 * QueenB's `opening` and `hints` of a stage are written by hand in its content file, not made by a converter. A
 * converter that rewrites the file keeps them, so running it again cannot erase them.
 */
import { existsSync, readFileSync } from 'node:fs';

const KEPT = ['opening', 'hints'] as const;

/** `made` with the `opening` and `hints` that `existing` (the file as it is now) has, first, as they are written */
export function withQueenBLines<T extends object>(made: T, existing: unknown): T {
  if (typeof existing !== 'object' || existing === null) return made;
  const kept: Record<string, unknown> = {};
  for (const key of KEPT) {
    const value = (existing as Record<string, unknown>)[key];
    if (value !== undefined) kept[key] = value;
  }
  return { ...kept, ...made };
}

/** The same, reading the file at `file` (a file that is not there has nothing to keep) */
export function keepQueenBLinesOf<T extends object>(made: T, file: string | URL): T {
  return withQueenBLines(
    made,
    existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as unknown) : undefined,
  );
}
