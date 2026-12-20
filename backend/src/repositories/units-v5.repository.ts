/**
 * Where version 5 units are kept (Step 9c of docs/phone-catalog.md). Built beside the live `UnitsRepository` and not part
 * of `Repositories`: production still serves version 4, and nothing reads or writes through this until the coordinated
 * cutover, when it takes the place of the version 4 one. So there is no union of the two versions anywhere.
 *
 * The same rules as every repository (repositories.ts): async, a missing record is `null`, what comes back is a copy, and
 * the ID, the dates and the unit's source and status are the repository's and the service's, never the author's.
 */
import type { UnitV5 } from '@beesafe/shared';

/** Who made a unit. A ready-made one (`ready`) is written by the content sync, never through here */
export type UnitSourceV5 = 'teacher' | 'ai';
export type UnitStatusV5 = 'draft' | 'review' | 'approved';

/** A saved unit: the document the author wrote, with the ID the server gave it */
export interface UnitRecordV5 {
  unit: UnitV5 & { id: string };
  createdBy: string;
  /** ISO 8601 */
  createdAt: string;
  /** ISO 8601, when the content last changed (the creation time until it is edited) */
  updatedAt: string;
  /**
   * An opaque token that changes with every edit of the content. An edit says which one it started from, and is refused
   * if the unit has changed since, so two editors cannot silently overwrite each other. Never compare it as a time
   */
  revision: string;
  source: UnitSourceV5;
  status: UnitStatusV5;
}

/** What is saved: a checked draft (no `id`, `n`, `demo` or `mine`), and who it is for */
export interface NewUnitV5 {
  unit: UnitV5;
  createdBy: string;
  source: UnitSourceV5;
}

/** An edit: the new content, and the state of the unit it applies to */
export interface UnitChangeV5 {
  /** The whole new document, checked, without `id`, `n`, `demo` or `mine`. Its language is the saved unit's own */
  unit: UnitV5;
  /** The edit applies only if the unit still has exactly this revision and status. Checked in the same step as the write */
  expected: { revision: string; status: UnitStatusV5 };
}

export interface UnitsV5Repository {
  /**
   * Saves the unit and its translation in the unit's own language together, with a new ID, which is also written in the
   * unit. It starts as a draft. Either both are saved or neither is
   */
  create(input: NewUnitV5): Promise<UnitRecordV5>;
  /**
   * Replaces the content of a saved unit. Keeps its ID, owner, source, status and creation time, and gives it a new
   * revision. `null` when no unit has that ID, revision and status any more (it was edited or published meanwhile, or never
   * was): nothing is written then
   */
  update(id: string, change: UnitChangeV5): Promise<UnitRecordV5 | null>;
  /**
   * Publishes a draft (section 20 of docs/phone-catalog.md): the unit and its translation become `approved`, and it gets a
   * new revision, so a page still editing the draft is refused. Only if the unit is still a draft with exactly this
   * revision, checked in the same step as the write, so a publish and an edit can never both succeed. `null` otherwise,
   * and nothing is written
   */
  publish(id: string, expected: { revision: string }): Promise<UnitRecordV5 | null>;
  /** The units a player made, in the order they were saved */
  listByCreator(playerId: string): Promise<UnitRecordV5[]>;
  /** A saved unit by its ID, in the language it was written in. It holds no rule about who may see it */
  findById(id: string): Promise<UnitRecordV5 | null>;
}
