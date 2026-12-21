// The app's own content, loaded once for the tests, and things made from it.
import type { StoredUnit, Unit } from '@beesafe/shared/legacy';
import { loadReadyContent } from '../../legacy/content/ready-content.ts';

export const content = await loadReadyContent();

/** A valid unit as a player would save it: a ready-made unit in the template, without its ID */
export function newUnit(title = 'יחידה חדשה'): Unit {
  const ready = content.units
    .map(({ unit }) => unit)
    .find((unit): unit is StoredUnit & Unit => unit.rich !== true);
  if (!ready) throw new Error('backend/content has no unit in the template');
  // A new unit, as a teacher sends it: without the fields the site fills in.
  const { id: _id, demo: _demo, n: _n, ...unit } = structuredClone(ready);
  return { ...unit, title };
}
