import type { UserRole } from '@beesafe/shared';

/** The authenticated player used for unit authorization */
export interface UnitViewer {
  playerId: string;
  role: UserRole;
}

/**
 * Checks whether the viewer can open a unit before accessing progress or changing the current unit.
 */
export interface UnitAccess {
  requireVisible(viewer: UnitViewer, unitId: string): Promise<void>;
}

/** What publishing to the feed needs: a unit by its ID, with who made it. `createdBy` is null for a ready-made unit */
export interface UnitLookup {
  require(
    unitId: string,
  ): Promise<{ unit: { id: string; title: string; summary: string }; createdBy: string | null }>;
}

/** What the class dashboard needs of the units: the ready-made ones it can assign, and a unit's title */
export interface AssignableUnits {
  /**
   * The teacher may assign ready-made units, localized to `lang` when available, and units they published.
   */
  readyUnits(teacherId: string, lang?: string): Promise<{ id: string; title: string }[]>;
  /** The title of a unit in `lang`, or null when there is no such unit */
  titleOf(unitId: string, lang?: string): Promise<string | null>;
  /** Whether the teacher may assign the unit: one of `readyUnits` */
  isAssignable(teacherId: string, unitId: string): Promise<boolean>;
}
