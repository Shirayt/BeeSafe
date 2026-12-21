// The ready-made units of backend/content, as the tests of the unit template use them: real units, so a change in
// the template that they do not fit is found.
import { readFileSync } from 'node:fs';
import type { Unit } from '../../src/unit/unit.generated.ts';

const FILE = new URL('../../../backend/legacy/data/he/units.json', import.meta.url);

/** Every ready-made unit, as it is written in the file */
export const readyUnits = JSON.parse(readFileSync(FILE, 'utf8')) as (Unit & { rich?: boolean })[];

/** The ready-made units written in the template (not "stranger", whose content is in the stage files) */
export const templateUnits: Unit[] = readyUnits.filter((unit) => !unit.rich);

/** A fresh copy of the demo unit "bully", a full and valid unit in the template */
export function bully(): Unit {
  const unit = templateUnits.find(({ id }) => id === 'bully');
  if (!unit) throw new Error('backend/legacy/data/he/units.json has no unit "bully"');
  return structuredClone(unit);
}
