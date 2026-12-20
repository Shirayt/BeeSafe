import { parseDraftV5, type UserRole } from '@beesafe/shared';
import { ConflictError, ForbiddenError, NotFoundError, UnprocessableError } from '../errors/app-error.ts';
import type { UnitRecordV5, UnitsV5Repository } from '../repositories/units-v5.repository.ts';

/** Who is asking: the session's player and role */
export interface UnitViewerV5 {
  playerId: string;
  role: UserRole;
}

/**
 * Draft access rules for the v5 demo. Both repositories use the same service and
 * share the validation endpoint's draft parser.
 *
 * - A teacher reads and edits only the units they made. Another teacher's unit, a ready-made one and one that does not
 *   exist are the same answer (404), so the answer does not say which IDs exist.
 * - A student reads a unit only when it is published (`approved`) and they are assigned it. A draft is never theirs.
 * - A teacher publishes a draft they made, so it can be assigned to their own classes (section 20 of
 *   docs/phone-catalog.md). From then on it is read-only: the same check as an edit, in the same step as the write.
 * - Only a draft can be edited. A published unit has assignments and saved progress, so changing it needs revisions, which
 *   do not exist yet: it is refused (409 `unit_published`), not changed.
 */
export class UnitsV5Service {
  readonly #units: UnitsV5Repository;
  readonly #isAssigned: (playerId: string, unitId: string) => Promise<boolean>;

  constructor(
    units: UnitsV5Repository,
    options: { isAssigned?: (playerId: string, unitId: string) => Promise<boolean> } = {},
  ) {
    this.#units = units;
    /* Without a way to know, nobody is assigned: the safe answer */
    this.#isAssigned = options.isAssigned ?? (() => Promise.resolve(false));
  }

  /**
   * Saves a draft for the viewer, who must be a teacher (403 `teacher_required` otherwise, and nothing is checked or saved),
   * as a draft unit. A draft that has a problem, including one that carries `id`, `n`, `demo`,
   * `mine` or `rich`, is a 422 `invalid_unit` with the problems in `details`, and nothing is saved. It does not take
   * `source` or `status`: a teacher's unit is `teacher`, and the AI's (Step 10) will be `ai`, set by whoever calls
   */
  async create(
    viewer: UnitViewerV5,
    draft: unknown,
    source: 'teacher' | 'ai' = 'teacher',
  ): Promise<UnitRecordV5> {
    requireTeacher(viewer);
    const unit = this.#checked(draft);
    return this.#units.create({ unit, createdBy: viewer.playerId, source });
  }

  /** A saved unit, whoever asks: for the services that decide who may see it themselves (publishing). No rule of reading is applied */
  find(id: string): Promise<UnitRecordV5 | null> {
    return this.#units.findById(id);
  }

  /** One unit the viewer may see, or 404 */
  async get(viewer: UnitViewerV5, unitId: string): Promise<UnitRecordV5> {
    const record = await this.#units.findById(unitId);
    if (!record || !(await this.#mayRead(viewer, record))) throw notFound();
    return record;
  }

  /** The units a teacher made, in the order they were saved */
  async listMine(viewer: UnitViewerV5): Promise<UnitRecordV5[]> {
    requireTeacher(viewer);
    return this.#units.listByCreator(viewer.playerId);
  }

  /**
   * Replaces a draft the teacher made. `revision` is the one the page was given with the unit: if the unit has been saved
   * since (another tab, another device), it is a 409 `unit_changed` and nothing is written, and the page reads it again.
   * The unit keeps its ID, owner, source, status, creation time and language; only the content changes
   */
  async update(
    viewer: UnitViewerV5,
    unitId: string,
    draft: unknown,
    revision: string,
  ): Promise<UnitRecordV5> {
    requireTeacher(viewer);
    const record = await this.#units.findById(unitId);
    if (record?.createdBy !== viewer.playerId) throw notFound();
    if (record.status !== 'draft')
      throw new ConflictError('unit_published', 'A published unit cannot be edited, only a draft');
    if (record.revision !== revision)
      throw new ConflictError('unit_changed', 'The unit was changed after you opened it');
    const unit = this.#checked(draft, record.unit.lang);
    const updated = await this.#units.update(unitId, {
      unit,
      expected: { revision: record.revision, status: record.status },
    });
    /* It changed between the read above and the write: the same answer as a stale revision */
    if (!updated) throw new ConflictError('unit_changed', 'The unit was changed after you opened it');
    return updated;
  }

  /**
   * Publishes a draft the teacher made, from the revision their page holds. Another teacher's unit, or none, is 404; a unit
   * already published is 409 `unit_published`; a draft saved since the page read it (another tab) is 409 `unit_changed`.
   * The draft was checked against the template when it was saved, and its content does not change here
   */
  async publish(viewer: UnitViewerV5, unitId: string, revision: string): Promise<UnitRecordV5> {
    requireTeacher(viewer);
    const record = await this.#units.findById(unitId);
    if (record?.createdBy !== viewer.playerId) throw notFound();
    if (record.status !== 'draft') throw new ConflictError('unit_published', 'The unit is already published');
    if (record.revision !== revision)
      throw new ConflictError('unit_changed', 'The unit was changed after you opened it');
    const published = await this.#units.publish(unitId, { revision });
    /* Edited or published between the read above and the write */
    if (!published) throw new ConflictError('unit_changed', 'The unit was changed after you opened it');
    return published;
  }

  async #mayRead(viewer: UnitViewerV5, record: UnitRecordV5): Promise<boolean> {
    if (viewer.role === 'teacher') return record.createdBy === viewer.playerId;
    return record.status === 'approved' && (await this.#isAssigned(viewer.playerId, record.unit.id));
  }

  /** The draft as a typed unit, or 422 with every problem. With `lang`, the draft must be in that language */
  #checked(draft: unknown, lang?: string) {
    const parsed = parseDraftV5(draft, lang);
    if (!parsed.ok)
      throw new UnprocessableError(
        'invalid_unit',
        'The unit does not fit the unit template',
        parsed.problems,
      );
    return structuredClone(parsed.unit);
  }
}

const notFound = () => new NotFoundError('unit_not_found', 'Unit not found');

function requireTeacher({ role }: UnitViewerV5): void {
  if (role !== 'teacher')
    throw new ForbiddenError('teacher_required', 'This action requires a teacher account');
}
