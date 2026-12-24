import {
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
import { timestamp, type LocalOptions } from './options.ts';
import type { Store } from './store.ts';

/** The newest first, then by ID, as the query of the Postgres one */
const newestFirst = (a: ClassLesson, b: ClassLesson): number => {
  if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
  return a.id < b.id ? -1 : 1;
};

export class LocalClassLessonsRepository implements ClassLessonsRepository {
  readonly #store: Store;
  readonly #options: LocalOptions;

  constructor(store: Store, options: LocalOptions) {
    this.#store = store;
    this.#options = options;
  }

  async create(input: NewClassLesson): Promise<ClassLesson> {
    const createdAt = timestamp(this.#options);
    const lesson: ClassLesson = {
      ...newClassLessonSchema.parse(input),
      id: this.#options.newId(),
      editedTexts: null,
      revision: 1,
      createdAt,
      updatedAt: createdAt,
    };
    await this.#store.write((data) => {
      data.classLessons.push(structuredClone(lesson));
    });
    return lesson;
  }

  find(classId: string, id: string): Promise<ClassLesson | null> {
    return this.#store.read(({ classLessons }) =>
      structuredClone(classLessons.find((lesson) => lesson.id === id && lesson.classId === classId) ?? null),
    );
  }

  listByClassUnit(
    classId: string,
    unitId: string,
    lang: ClassLesson['lang'],
    limit: number,
  ): Promise<ClassLesson[]> {
    return this.#store.read(({ classLessons }) =>
      structuredClone(
        classLessons
          .filter((lesson) => lesson.classId === classId && lesson.unitId === unitId && lesson.lang === lang)
          .sort(newestFirst)
          .slice(0, limit),
      ),
    );
  }

  async saveEdits(
    classId: string,
    id: string,
    expectedRevision: number,
    editedTexts: Record<string, string>,
  ): Promise<ClassLessonWrite> {
    return this.#update(classId, id, expectedRevision, { editedTexts: editedTextsSchema.parse(editedTexts) });
  }

  async replaceGenerated(
    classId: string,
    id: string,
    expectedRevision: number,
    input: GeneratedClassLesson,
  ): Promise<ClassLessonWrite> {
    return this.#update(classId, id, expectedRevision, {
      ...generatedClassLessonSchema.parse(input),
      editedTexts: null,
    });
  }

  /** Looked up inside the write, so of two writes at once only one is saved */
  #update(
    classId: string,
    id: string,
    expectedRevision: number,
    change: Partial<ClassLesson>,
  ): Promise<ClassLessonWrite> {
    return this.#store.write(({ classLessons }): ClassLessonWrite => {
      const lesson = classLessons.find((each) => each.id === id && each.classId === classId);
      if (!lesson) return { status: 'not_found' };
      if (lesson.revision !== expectedRevision) return { status: 'conflict' };
      Object.assign(lesson, structuredClone(change), {
        revision: lesson.revision + 1,
        updatedAt: timestamp(this.#options),
      });
      return { status: 'saved', lesson: structuredClone(lesson) };
    });
  }
}
