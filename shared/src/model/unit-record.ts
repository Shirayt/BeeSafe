/** A unit as it is stored: the unit itself, and who made it and when */
import type { RichUnit } from '../unit/parse-unit.ts';
import type { Unit } from '../unit/unit.generated.ts';

/** The ready-made unit a player is shown until they choose another (`Player.currentUnitId` null) */
export const DEFAULT_UNIT_ID = 'stranger';

/** A unit with its ID: every stored unit has one. A ready-made unit can be rich (check `rich` first) */
export type StoredUnit = (Unit | RichUnit) & { id: string };

/** A ready-made unit with pages of its own; the others are played in the template's pages */
export const isRichUnit = (unit: StoredUnit): unit is RichUnit & { id: string } =>
  'rich' in unit && unit.rich;

export interface UnitRecord {
  unit: StoredUnit;
  /** The player who made it; null for a ready-made unit */
  createdBy: string | null;
  /** ISO 8601; null for a ready-made unit */
  createdAt: string | null;
}

/** What a player saves; the ID and the date are given when it is saved */
export interface NewUnit {
  unit: Unit;
  createdBy: string;
}
