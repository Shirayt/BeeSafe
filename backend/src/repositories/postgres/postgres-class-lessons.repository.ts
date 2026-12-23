import {
  classLessonSchema,
  editedTextsSchema,
  generatedClassLessonSchema,
  newClassLessonSchema,
} from '../../schemas/class-lessons.ts';
import type {
  ClassLesson,
  ClassLessonsRepository,
  ClassLessonWrite,
  GeneratedClassLesson,
  NewClassLesson,
} from '../class-lessons.repository.ts';
import { iso, isUuid, json, type Db } from './db.ts';

const LESSON = `id::text as "id", class_id::text as "classId", unit_id as "unitId", lang,
  base_lesson_id as "baseLessonId", base_lesson_version as "baseLessonVersion", duration,
  age_group as "ageGroup", focus_stage as "focusStage", source, model, prompt_version as "promptVersion",
  generated, edited_texts as "editedTexts", revision,
  ${iso('created_at')} as "createdAt", ${iso('updated_at')} as "updatedAt"`;

/** A row is checked before it is used: Postgres knows only that `generated` is some array, and `edited_texts` some object */
const toLesson = (row: object): ClassLesson => classLessonSchema.parse(row);

export class PostgresClassLessonsRepository implements ClassLessonsRepository {
  readonly #db: Db;

  constructor(db: Db) {
    this.#db = db;
  }

  async create(input: NewClassLesson): Promise<ClassLesson> {
    const lesson = newClassLessonSchema.parse(input);
    const [row] = await this.#db.query(
      `insert into class_lessons (class_id, unit_id, lang, base_lesson_id, base_lesson_version, duration,
         age_group, focus_stage, source, model, prompt_version, generated)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::text::jsonb)
       returning ${LESSON}`,
      [
        lesson.classId,
        lesson.unitId,
        lesson.lang,
        lesson.baseLessonId,
        lesson.baseLessonVersion,
        lesson.duration,
        lesson.ageGroup,
        lesson.focusStage,
        lesson.source,
        lesson.model,
        lesson.promptVersion,
        json(lesson.generated),
      ],
    );
    if (!row) throw new Error('The class lesson was not saved');
    return toLesson(row);
  }

  async find(classId: string, id: string): Promise<ClassLesson | null> {
    if (!isUuid(classId) || !isUuid(id)) return null;
    const [row] = await this.#db.query(
      `select ${LESSON} from class_lessons where id = $1 and class_id = $2`,
      [id, classId],
    );
    return row ? toLesson(row) : null;
  }

  async listByClassUnit(
    classId: string,
    unitId: string,
    lang: ClassLesson['lang'],
    limit: number,
  ): Promise<ClassLesson[]> {
    if (!isUuid(classId)) return [];
    /* The table's own columns: the names of LESSON are text */
    const rows = await this.#db.query(
      `select ${LESSON} from class_lessons where class_id = $1 and unit_id = $2 and class_lessons.lang = $3
       order by class_lessons.created_at desc, class_lessons.id limit $4`,
      [classId, unitId, lang, limit],
    );
    return rows.map(toLesson);
  }

  saveEdits(
    classId: string,
    id: string,
    expectedRevision: number,
    editedTexts: Record<string, string>,
  ): Promise<ClassLessonWrite> {
    return this.#update(classId, id, expectedRevision, () => ({
      set: 'edited_texts = $4::text::jsonb',
      values: [json(editedTextsSchema.parse(editedTexts))],
    }));
  }

  replaceGenerated(
    classId: string,
    id: string,
    expectedRevision: number,
    input: GeneratedClassLesson,
  ): Promise<ClassLessonWrite> {
    return this.#update(classId, id, expectedRevision, () => {
      const { generated, source, model, promptVersion, duration, ageGroup } =
        generatedClassLessonSchema.parse(input);
      return {
        set: `generated = $4::text::jsonb, source = $5, model = $6, prompt_version = $7, duration = $8,
              age_group = $9, edited_texts = null`,
        values: [json(generated), source, model, promptVersion, duration, ageGroup],
      };
    });
  }

  /** `change` gives the columns to set, their values from $4 on */
  async #update(
    classId: string,
    id: string,
    expectedRevision: number,
    change: () => { set: string; values: unknown[] },
  ): Promise<ClassLessonWrite> {
    const { set, values } = change();
    if (!isUuid(classId) || !isUuid(id)) return { status: 'not_found' };
    /* One statement: it writes only if the revision is still the one the change started from */
    const [row] = await this.#db.query(
      `update class_lessons set ${set}, revision = revision + 1, updated_at = now()
       where id = $1 and class_id = $2 and revision = $3 returning ${LESSON}`,
      [id, classId, expectedRevision, ...values],
    );
    if (row) return { status: 'saved', lesson: toLesson(row) };
    const found = await this.#db.query('select 1 from class_lessons where id = $1 and class_id = $2', [
      id,
      classId,
    ]);
    return { status: found.length > 0 ? 'conflict' : 'not_found' };
  }
}
