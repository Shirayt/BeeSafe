import type {
  ClassLessonLang,
  ClassLessonsQuery,
  ClassLessonsResponse,
  ClassLessonView,
  CreateClassLessonRequest,
  EditClassLessonRequest,
  LessonAvailabilityQuery,
  LessonAvailabilityResponse,
  RewriteClassLessonRequest,
} from '@beesafe/shared';
import { queryOptions } from '@tanstack/react-query';
import { request, segment } from './http.ts';
import { queryKeys } from './query-keys.ts';

const lessonsPath = (classId: string) => `/teacher/classes/${segment(classId)}/lessons`;

/** The language of the lessons for a teacher page shown in `lang` */
export const lessonLang = (lang: string): ClassLessonLang => (lang === 'ar' ? 'ar' : 'he');

/** Which units of the class a lesson can be made about, and whether the AI can be asked for changes */
export const lessonAvailabilityQuery = (classId: string, lang: ClassLessonLang) =>
  queryOptions({
    queryKey: queryKeys.lessons.availability(classId, lang),
    queryFn: ({ signal }) =>
      request<LessonAvailabilityResponse>(
        'GET',
        `${lessonsPath(classId)}/availability?${new URLSearchParams({ lang } satisfies LessonAvailabilityQuery).toString()}`,
        { signal },
      ),
  });

/** The class's earlier lessons about a unit, the newest first */
export const classLessonsQuery = (classId: string, { unitId, lang }: ClassLessonsQuery) =>
  queryOptions({
    queryKey: queryKeys.lessons.list(classId, unitId, lang),
    queryFn: ({ signal }) =>
      request<ClassLessonsResponse>(
        'GET',
        `${lessonsPath(classId)}?${new URLSearchParams({ unitId, lang }).toString()}`,
        { signal },
      ),
    refetchOnMount: 'always',
  });

export const classLessonQuery = (classId: string, lessonId: string) =>
  queryOptions({
    queryKey: queryKeys.lessons.one(classId, lessonId),
    queryFn: ({ signal }) =>
      request<ClassLessonView>('GET', `${lessonsPath(classId)}/${segment(lessonId)}`, { signal }),
    refetchOnMount: 'always',
    /* A lesson changes only by what she does here; another tab's change is met as a conflict when she saves */
    refetchOnWindowFocus: false,
  });

export const createClassLesson = (classId: string, body: CreateClassLessonRequest, signal: AbortSignal) =>
  request<ClassLessonView>('POST', lessonsPath(classId), { body, signal });

export const editClassLesson = (classId: string, lessonId: string, body: EditClassLessonRequest) =>
  request<ClassLessonView>('PATCH', `${lessonsPath(classId)}/${segment(lessonId)}`, { body });

export const rewriteClassLesson = (
  classId: string,
  lessonId: string,
  body: RewriteClassLessonRequest,
  signal: AbortSignal,
) =>
  request<ClassLessonView>('POST', `${lessonsPath(classId)}/${segment(lessonId)}/rewrite`, { body, signal });
