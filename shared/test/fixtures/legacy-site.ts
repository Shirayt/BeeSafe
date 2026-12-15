// The old site (legacy/), loaded once in a fake window. Two uses:
// - the ready-made units, which are still written there (they move to the server in phase 3 of the plan)
// - the parity tests (legacy-parity.test.ts), which check that the new code gives the same results as the old
// Deleted with legacy/.
import {
  I18N_SCRIPTS,
  browserGlobals,
  loadBrowserScripts,
  plain,
} from '../../../legacy/scripts/load-browser-scripts.mjs';
import type { SchemaNode } from '../../src/json-schema/schema-node.ts';
import type { Unit } from '../../src/unit/unit.generated.ts';

/** What the old site's scripts put on window, as far as the tests use it */
export interface LegacySite {
  SQU: {
    all: () => (Unit & { rich?: boolean })[];
    byId: (id: string) => Unit | undefined;
    problems: (
      unit: unknown,
    ) => { path: string; code: string; params: Record<string, unknown>; message: string }[];
    upgrade: (unit: unknown) => unknown;
    withoutUnknownFields: (unit: unknown) => unknown;
    LIMITS: unknown;
    SCREENS: unknown;
  };
  UnitTemplate: { VERSION: number; schema: SchemaNode };
  I18n: { t: (key: string) => string };
}

export const legacy = loadBrowserScripts(
  [
    ...I18N_SCRIPTS,
    'js/content/he/units.js',
    'js/shared/json-schema.js',
    'js/shared/unit-template.js',
    'js/shared/units.js',
  ],
  { ...browserGlobals(), Utils: { readSaved: () => null, readProgress: () => ({}) } },
) as unknown as LegacySite;

/** Every ready-made unit, as the old site reads it (upgraded to the current version) */
export const readyUnits: Unit[] = plain(legacy.SQU.all());

/** The ready-made units written in the template (not "stranger", whose content is in the stage files) */
export const templateUnits: Unit[] = plain(legacy.SQU.all().filter((unit) => !unit.rich));

/** A fresh copy of the demo unit "bully", a full and valid unit in the template */
export function bully(): Unit {
  const unit = legacy.SQU.byId('bully');
  if (!unit) throw new Error('legacy/js/content/he/units.js has no unit "bully"');
  return plain(unit);
}
