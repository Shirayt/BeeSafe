import {
  LESSON_TEXT_MAX,
  type ClassLessonsQuery,
  type ClassLessonsResponse,
  type ClassLessonView,
  type CreateClassLessonRequest,
  type EditClassLessonRequest,
  type LessonAvailabilityQuery,
  type LessonAvailabilityResponse,
  type RewriteClassLessonRequest,
} from '@beesafe/shared';
import {
  AppError,
  ConflictError,
  NotFoundError,
  ValidationError,
  type RequestIssue,
} from '../errors/app-error.ts';
import type { BaseLessonCatalog } from '../lessons/base-lesson-catalog.ts';
import type { BaseLesson } from '../lessons/base-lesson.ts';
import {
  LessonAdapter,
  LessonRequestRejectedError,
  type AdaptedLesson,
  type AdaptLessonRequest,
  type LessonAdapterOptions,
} from '../lessons/lesson-adapter.ts';
import type { ClassLesson, ClassLessonWrite } from '../repositories/class-lessons.repository.ts';
import type { SharedRepositories } from '../repositories/repositories.ts';
import { requireOwnedClass } from './class-access.ts';
import type { LessonLimits } from './lesson-limits.ts';
import type { UnitViewer } from './unit-access.ts';
import type { UnitsV5Catalog } from './units-v5-catalog.service.ts';

type LessonRepositories = Pick<
  SharedRepositories,
  'organizations' | 'classes' | 'assignments' | 'classLessons'
>;

/** The model that adapts the lessons. Its transport must have a moderator */
export type LessonModel = NonNullable<LessonAdapterOptions['ai']>;

const MAX_LISTED = 20;

/**
 * The lessons a teacher makes for her class about a ready-made unit: a base lesson for the class's age, adapted by AI when
 * she asks for something, which she may then edit. The model gets the unit's and the lesson's texts, their ages and her
 * request, and nothing the server knows about a class or a person. The request is never saved or logged
 */
export class ClassLessonsService {
  readonly #repos: LessonRepositories;
  readonly #units: Pick<UnitsV5Catalog, 'get' | 'require'>;
  readonly #baseLessons: BaseLessonCatalog;
  readonly #allowDrafts: boolean;
  readonly #hasModel: boolean;
  readonly #adapter: LessonAdapter;
  readonly #limits: LessonLimits;

  constructor({
    repos,
    units,
    baseLessons,
    allowDrafts,
    ai,
    limits,
    logger,
  }: {
    repos: LessonRepositories;
    units: Pick<UnitsV5Catalog, 'get' | 'require'>;
    baseLessons: BaseLessonCatalog;
    /** Whether a base lesson that was not approved yet may be used */
    allowDrafts: boolean;
    /** `null`: every lesson is the base text */
    ai: LessonModel | null;
    limits: LessonLimits;
    logger?: LessonAdapterOptions['logger'];
  }) {
    this.#repos = repos;
    this.#units = units;
    this.#baseLessons = baseLessons;
    this.#allowDrafts = allowDrafts;
    this.#hasModel = ai !== null;
    this.#adapter = new LessonAdapter({ ai, ...(logger && { logger }) });
    this.#limits = limits;
  }

  /** The units of the class a lesson can be made about, and whether the AI can be asked for changes */
  async availability(
    teacherId: string,
    classId: string,
    { lang }: LessonAvailabilityQuery,
  ): Promise<LessonAvailabilityResponse> {
    await requireOwnedClass(this.#repos, teacherId, classId);
    const assignments = await this.#repos.assignments.listByClass(classId);
    const units = await Promise.all(
      [...new Set(assignments.map(({ unitId }) => unitId))].map(async (unitId) => {
        const ageGroups = this.#baseLessons.ageGroups(unitId, lang, { allowDrafts: this.#allowDrafts });
        return ageGroups.length > 0 && (await this.#isReadyMade(unitId)) ? { unitId, ageGroups } : null;
      }),
    );
    return { aiAvailable: this.#hasModel, units: units.filter((unit) => unit !== null) };
  }

  async list(
    teacherId: string,
    classId: string,
    { unitId, lang }: ClassLessonsQuery,
  ): Promise<ClassLessonsResponse> {
    await requireOwnedClass(this.#repos, teacherId, classId);
    const lessons = await this.#repos.classLessons.listByClassUnit(classId, unitId, lang, MAX_LISTED);
    return {
      lessons: lessons.map(({ id, lang, duration, ageGroup, focusStage, createdAt, updatedAt }) => ({
        id,
        lang,
        duration,
        ageGroup,
        focusStage,
        createdAt,
        updatedAt,
      })),
    };
  }

  /** Saves a new lesson: adapted when the teacher asked for something, and the base text when she did not or it failed */
  async create(
    viewer: UnitViewer,
    classId: string,
    { unitId, lang, duration, ageGroup, focusStage, request }: CreateClassLessonRequest,
    signal?: AbortSignal,
  ): Promise<ClassLessonView> {
    await requireOwnedClass(this.#repos, viewer.playerId, classId);
    const base = this.#baseOf({ unitId, lang, ageGroup });
    if (!base || !(await this.#isOffered(classId, unitId))) throw notAvailable();
    const adapted = await this.#adapt(
      viewer,
      { lesson: base, duration, focusStage, request, fresh: false, signal },
      this.#hasModel && request !== null,
    );
    const lesson = await this.#repos.classLessons.create({
      classId,
      unitId,
      lang,
      baseLessonId: base.id,
      baseLessonVersion: base.version,
      duration,
      ageGroup,
      focusStage,
      source: adapted.source,
      model: adapted.model,
      promptVersion: adapted.promptVersion,
      generated: adapted.sections,
    });
    return this.#view(lesson, request === null ? null : adapted.source === 'adapted');
  }

  async get(teacherId: string, classId: string, lessonId: string): Promise<ClassLessonView> {
    return this.#view(await this.#requireLesson(teacherId, classId, lessonId));
  }

  /** Replaces all the teacher's edits. A text that is the same as the generated one is not an edit */
  async saveEdits(
    teacherId: string,
    classId: string,
    lessonId: string,
    { revision, texts }: EditClassLessonRequest,
  ): Promise<ClassLessonView> {
    const lesson = await this.#requireLesson(teacherId, classId, lessonId);
    if (lesson.revision !== revision) throw conflict();
    const edits = editsOf(lesson, texts);
    const { classLessons } = this.#repos;
    /* The repository saves edits, and has no write that only clears them. Writing the same generated sections again does
       that, under the same revision check: `edited_texts` is null again, and nothing else changes */
    const write =
      edits === null
        ? classLessons.replaceGenerated(classId, lessonId, revision, lesson)
        : classLessons.saveEdits(classId, lessonId, revision, edits);
    return this.#saved(await write);
  }

  /** Asks the model for a new text, which replaces the lesson's with its edits. When it gives none, nothing changes */
  async rewrite(
    viewer: UnitViewer,
    classId: string,
    lessonId: string,
    { revision, request }: RewriteClassLessonRequest,
    signal?: AbortSignal,
  ): Promise<ClassLessonView> {
    const lesson = await this.#requireLesson(viewer.playerId, classId, lessonId);
    if (lesson.revision !== revision) throw conflict();
    const base = this.#baseOf(lesson);
    if (!base) throw notAvailable();
    if (base.id !== lesson.baseLessonId || base.version !== lesson.baseLessonVersion)
      throw new ConflictError('lesson_base_changed', 'The base lesson was changed since the lesson was made');
    if (!this.#hasModel) throw rewriteUnavailable();
    const { duration, ageGroup, focusStage } = lesson;
    const adapted = await this.#adapt(
      viewer,
      { lesson: base, duration, focusStage, request, fresh: true, signal },
      true,
    );
    if (adapted.source === 'base') throw rewriteUnavailable();
    const { sections, source, model, promptVersion } = adapted;
    return this.#saved(
      await this.#repos.classLessons.replaceGenerated(classId, lessonId, revision, {
        generated: sections,
        source,
        model,
        promptVersion,
        duration,
        ageGroup,
      }),
      request === null ? null : true,
    );
  }

  /** The adapted lesson, within the teacher's limits when it may call the model. Throws the signal's reason once aborted */
  async #adapt(
    viewer: UnitViewer,
    request: Omit<AdaptLessonRequest, 'unit'>,
    callsModel: boolean,
  ): Promise<AdaptedLesson> {
    const { lesson, signal } = request;
    const { title, summary } = (await this.#units.get(viewer, lesson.unitId, lesson.lang)).unit;
    signal?.throwIfAborted();
    const release = callsModel ? this.#limits.acquire(viewer.playerId) : undefined;
    try {
      const adapted = await this.#adapter.adapt({ ...request, unit: { title, summary } });
      signal?.throwIfAborted();
      return adapted;
    } catch (error) {
      if (error instanceof LessonRequestRejectedError)
        throw new AppError(400, 'lesson_request_rejected', 'The request for the lesson was refused');
      throw error;
    } finally {
      release?.();
    }
  }

  /** Whether the unit is a ready-made one that the class is assigned */
  async #isOffered(classId: string, unitId: string): Promise<boolean> {
    const assignments = await this.#repos.assignments.listByClass(classId);
    return assignments.some((each) => each.unitId === unitId) && this.#isReadyMade(unitId);
  }

  async #isReadyMade(unitId: string): Promise<boolean> {
    try {
      return (await this.#units.require(unitId)).createdBy === null;
    } catch (error) {
      if (error instanceof NotFoundError) return false;
      throw error;
    }
  }

  #baseOf({ unitId, lang, ageGroup }: Pick<ClassLesson, 'unitId' | 'lang' | 'ageGroup'>): BaseLesson | null {
    return this.#baseLessons.find(unitId, lang, ageGroup, { allowDrafts: this.#allowDrafts });
  }

  async #requireLesson(teacherId: string, classId: string, lessonId: string): Promise<ClassLesson> {
    await requireOwnedClass(this.#repos, teacherId, classId);
    const lesson = await this.#repos.classLessons.find(classId, lessonId);
    if (!lesson) throw notFound();
    return lesson;
  }

  #saved(write: ClassLessonWrite, requestApplied: boolean | null = null): ClassLessonView {
    if (write.status === 'conflict') throw conflict();
    if (write.status === 'not_found') throw notFound();
    return this.#view(write.lesson, requestApplied);
  }

  /** Without the model and the prompt version, which are not for the client */
  #view(lesson: ClassLesson, requestApplied: boolean | null = null): ClassLessonView {
    const { id, unitId, lang, duration, ageGroup, focusStage, source, revision } = lesson;
    const edits = new Map(Object.entries(lesson.editedTexts ?? {}));
    return {
      id,
      unitId,
      lang,
      duration,
      ageGroup,
      focusStage,
      source,
      requestApplied,
      revision,
      createdAt: lesson.createdAt,
      updatedAt: lesson.updatedAt,
      sections: lesson.generated.map((section) => {
        const text = edits.get(section.id);
        return { ...section, text: text ?? section.text, edited: text !== undefined };
      }),
    };
  }
}

/** The texts that differ from the generated ones, or `null` when none does. The errors name a section, never its text */
function editsOf(
  { generated }: Pick<ClassLesson, 'generated'>,
  texts: Readonly<Record<string, string>>,
): Record<string, string> | null {
  const sections = new Map(generated.map((section) => [section.id, section]));
  const issues: RequestIssue[] = [];
  const edits: [string, string][] = [];
  for (const [id, sent] of Object.entries(texts)) {
    const section = sections.get(id);
    if (!section) {
      issues.push({ path: 'body.texts', message: 'The lesson has no such section' });
      continue;
    }
    const text = sent.trim();
    const problem = section.locked ? 'The section is locked' : textProblem(text);
    if (problem) issues.push({ path: `body.texts.${id}`, message: problem });
    else if (text !== section.text.trim()) edits.push([id, text]);
  }
  if (issues.length) throw new ValidationError(issues);
  return edits.length ? Object.fromEntries(edits) : null;
}

function textProblem(text: string): string | null {
  if (text === '') return 'The text is blank';
  if (text.length > LESSON_TEXT_MAX) return `The text is longer than ${String(LESSON_TEXT_MAX)} characters`;
  /* Postgres cannot store this character in jsonb */
  return text.includes('\0') ? 'The text has a character that cannot be saved' : null;
}

const notFound = () => new NotFoundError('lesson_not_found', 'Lesson not found');
const notAvailable = () =>
  new NotFoundError('lesson_not_available', 'There is no lesson for this unit in this class');
const conflict = () => new ConflictError('lesson_conflict', 'The lesson was changed since it was read');
const rewriteUnavailable = () =>
  new AppError(503, 'lesson_rewrite_unavailable', 'The lesson could not be rewritten and was not changed');
