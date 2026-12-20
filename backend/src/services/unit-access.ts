import type { UserRole } from '@beesafe/shared';

/** The authenticated player used for unit authorization */
export interface UnitViewer {
  playerId: string;
  role: UserRole;
}

/**
 * What the services that work inside a unit (progress, the player's current unit) need from the units: to know the viewer
 * may open it. The units service of the live app and of the version 5 demo both do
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
   * The units the teacher may assign: the ready-made ones, titled in `lang` when they have it, and on the version 5 server
   * also the ones the teacher made and published, in their own language (section 20 of docs/phone-catalog.md)
   */
  readyUnits(teacherId: string, lang?: string): Promise<{ id: string; title: string }[]>;
  /** The title of a unit in `lang`, or null when there is no such unit */
  titleOf(unitId: string, lang?: string): Promise<string | null>;
  /** Whether the teacher may assign the unit: one of `readyUnits` */
  isAssignable(teacherId: string, unitId: string): Promise<boolean>;
}
