import { withoutAdditional } from '../json-schema/validator.ts';
import { isRecord } from '../records.ts';
import { migrations } from './migrations.ts';
import { unitSchema, VERSION } from './schema.ts';

/**
 * A copy of the unit in the current version of the template: runs the migration steps from its version, in
 * order (no version = 1). A unit from a newer version, or with a version that is not valid, comes back as it
 * is, and problems() reports it. It never throws, even on a broken unit, because one bad saved unit must not
 * break the list of all of them.
 */
export function upgrade(unit: unknown): unknown {
  if (!isRecord(unit)) return unit;
  let upgraded = structuredClone(unit);
  const from = upgraded.templateVersion ?? 1;
  if (typeof from !== 'number' || !Number.isInteger(from) || from < 1 || from > VERSION) return upgraded;
  for (let version = from + 1; version <= VERSION; version++) {
    const step = migrations[version];
    if (!step) throw new Error(`migrations.ts has no step to template version ${String(version)}`);
    upgraded = step(upgraded);
  }
  upgraded.templateVersion = VERSION;
  return upgraded;
}

/** A copy of the unit without the fields the template does not have. For a unit from outside, such as Claude's */
export const withoutUnknownFields = (unit: unknown): unknown =>
  isRecord(unit) ? withoutAdditional(unitSchema, unit) : unit;
