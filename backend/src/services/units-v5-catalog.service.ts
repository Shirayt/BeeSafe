import {
  checkDraftV5,
  type UnitAssignmentSummary,
  type UnitViewV5,
  type ValidateUnitResponse,
} from '@beesafe/shared';
import type { ReadyContentV5, ReadyUnitV5 } from '../content/ready-content-v5.ts';
import { NotFoundError } from '../errors/app-error.ts';
import type { SharedRepositories } from '../repositories/repositories.ts';
import type { UnitRecordV5 } from '../repositories/units-v5.repository.ts';
import type { AssignableUnits, UnitAccess, UnitLookup, UnitViewer } from './unit-access.ts';
import type { UnitsV5Service } from './units-v5.service.ts';

/**
 * The units of the version 5 demo, as the API serves them: the ready-made version 5 documents, and the ones teachers
 * create. Each is the one whole document, with its four stages inside it, and it is sent as it is: nothing is converted,
 * and nothing is sent beside it.
 *
 * It is the version 5 counterpart of `UnitsService`, and the app starts with one or the other. The rules about who may
 * see or change a teacher's unit are `UnitsV5Service`'s; this adds the ready-made units, the languages and the
 * assignments (a student plays what a class is assigned), and gives the other services what they need of the units.
 */
export class UnitsV5Catalog implements UnitAccess, UnitLookup, AssignableUnits {
  readonly #units: UnitsV5Service;
  readonly #assignments: SharedRepositories['assignments'];
  /* The ready-made units by ID: the original, and its translations by language */
  readonly #ready = new Map<string, { original: ReadyUnitV5; byLang: Map<string, ReadyUnitV5> }>();

  constructor(dependencies: {
    ready: ReadyContentV5;
    units: UnitsV5Service;
    assignments: SharedRepositories['assignments'];
  }) {
    this.#units = dependencies.units;
    this.#assignments = dependencies.assignments;
    for (const original of dependencies.ready.units)
      this.#ready.set(original.id, { original, byLang: new Map() });
    for (const translation of dependencies.ready.translations)
      this.#ready.get(translation.id)?.byLang.set(translation.lang, translation);
  }

  /** The units the viewer sees: a student, the units assigned to them; a teacher, the ready-made ones and their own */
  async list(viewer: UnitViewer, lang?: string): Promise<UnitViewV5[]> {
    if (viewer.role === 'student') {
      const assigned = await this.activeStudentUnits(viewer.playerId);
      const views = await Promise.all(
        [...assigned].map(async ([id, assignment]) =>
          this.#ready.has(id) ? this.#readyView(id, lang, assignment) : this.#publishedView(id, assignment),
        ),
      );
      return views.filter((view) => view !== null);
    }
    const ready = [...this.#ready.keys()]
      .map((id) => this.#readyView(id, lang))
      .filter((view) => view !== null);
    const own = await this.#units.listMine(viewer);
    return [...ready, ...own.map((record) => ownView(record, viewer.playerId))];
  }

  /** One unit the viewer may see, or 404: the same answer for a unit that is not there and one that is not theirs */
  async get(viewer: UnitViewer, unitId: string, lang?: string): Promise<UnitViewV5> {
    if (this.#ready.has(unitId)) {
      if (viewer.role === 'student') {
        const assignment = (await this.activeStudentUnits(viewer.playerId)).get(unitId);
        if (!assignment) throw notFound();
        return this.#viewOf(unitId, lang, assignment);
      }
      return this.#viewOf(unitId, lang);
    }
    /* UnitsV5Service decides who may read it: its owner, or a student assigned it once it is published */
    const view = ownView(await this.#units.get(viewer, unitId), viewer.playerId);
    if (viewer.role !== 'student') return view;
    const assignment = (await this.activeStudentUnits(viewer.playerId)).get(unitId);
    return { ...view, ...(assignment && { assignment }) };
  }

  /** Publishes the teacher's draft, from the revision their page holds (UnitsV5Service.publish) */
  async publish(viewer: UnitViewer, unitId: string, revision: string): Promise<UnitViewV5> {
    return ownView(await this.#units.publish(viewer, unitId, revision), viewer.playerId);
  }

  async create(viewer: UnitViewer, draft: unknown): Promise<UnitViewV5> {
    return ownView(await this.#units.create(viewer, draft), viewer.playerId);
  }

  /** Replaces the teacher's draft `unitId`, from the `revision` the page was given with it */
  async update(viewer: UnitViewer, unitId: string, draft: unknown, revision: string): Promise<UnitViewV5> {
    return ownView(await this.#units.update(viewer, unitId, draft, revision), viewer.playerId);
  }

  /** Checks a draft and saves nothing */
  validateDraft(draft: unknown): ValidateUnitResponse {
    return checkDraftV5(draft);
  }

  /** One entry per unit, keeping the earliest active assignment if it appears in several classes */
  async activeStudentUnits(playerId: string): Promise<Map<string, UnitAssignmentSummary>> {
    const result = new Map<string, UnitAssignmentSummary>();
    for (const { unitId, className, dueAt } of await this.#assignments.listActiveByStudent(playerId))
      if (!result.has(unitId)) result.set(unitId, { className, dueAt });
    return result;
  }

  /** Whether `playerId` is assigned the unit now: how a student reaches a published unit */
  async isAssigned(playerId: string, unitId: string): Promise<boolean> {
    return (await this.activeStudentUnits(playerId)).has(unitId);
  }

  async requireVisible(viewer: UnitViewer, unitId: string): Promise<void> {
    await this.get(viewer, unitId);
  }

  async require(unitId: string) {
    const ready = this.#ready.get(unitId);
    if (ready) return { unit: ready.original, createdBy: null };
    /* Not the viewer's to read yet: whoever asks (publishing) checks who made it. A unit that is not there is a 404 */
    const record = await this.#units.find(unitId);
    if (!record) throw notFound();
    return { unit: record.unit, createdBy: record.createdBy };
  }

  /** The ready-made units, then the teacher's own published ones in the order they were made */
  async readyUnits(teacherId: string, lang?: string) {
    const ready = [...this.#ready.keys()]
      .map((id) => this.#readyIn(id, lang))
      .filter((unit) => unit !== null)
      .map(({ id, title }) => ({ id, title }));
    const own = (await this.#units.listMine({ playerId: teacherId, role: 'teacher' }))
      .filter(({ status }) => status === 'approved')
      .map(({ unit }) => ({ id: unit.id, title: unit.title }));
    return [...ready, ...own];
  }

  /** A ready-made unit's title in `lang`, or a saved unit's in its own language */
  async titleOf(unitId: string, lang?: string) {
    const ready = this.#readyIn(unitId, lang);
    if (ready) return ready.title;
    return (await this.#units.find(unitId))?.unit.title ?? null;
  }

  /** A ready-made unit, or one the teacher made and published */
  async isAssignable(teacherId: string, unitId: string) {
    if (this.#ready.has(unitId)) return true;
    const record = await this.#units.find(unitId);
    return record?.createdBy === teacherId && record.status === 'approved';
  }

  /* A ready-made unit in `lang` when it has a translation in it, and otherwise as it was written */
  #readyIn(unitId: string, lang?: string): ReadyUnitV5 | null {
    const ready = this.#ready.get(unitId);
    if (!ready) return null;
    return (lang === undefined ? undefined : ready.byLang.get(lang)) ?? ready.original;
  }

  #readyView(unitId: string, lang?: string, assignment?: UnitAssignmentSummary): UnitViewV5 | null {
    const unit = this.#readyIn(unitId, lang);
    return unit ? { unit, mine: false, ...(assignment && { assignment }) } : null;
  }

  /* A teacher's unit a student is assigned: only once it is published, in the language it was written in */
  async #publishedView(unitId: string, assignment: UnitAssignmentSummary): Promise<UnitViewV5 | null> {
    const record = await this.#units.find(unitId);
    if (record?.status !== 'approved') return null;
    return { unit: record.unit, mine: false, status: record.status, assignment };
  }

  #viewOf(unitId: string, lang?: string, assignment?: UnitAssignmentSummary): UnitViewV5 {
    const view = this.#readyView(unitId, lang, assignment);
    if (!view) throw notFound();
    return view;
  }
}

const notFound = () => new NotFoundError('unit_not_found', 'Unit not found');

/** A unit a teacher made, as its owner sees it: with the revision an edit is made from */
const ownView = (record: UnitRecordV5, viewerId: string): UnitViewV5 => {
  const mine = record.createdBy === viewerId;
  return {
    unit: record.unit,
    mine,
    status: record.status,
    ...(mine && { revision: record.revision }),
  };
};
