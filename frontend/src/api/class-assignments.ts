import type {
  AssignClassUnitRequest,
  AssignClassUnitResponse,
  ClassProgressResponse,
  TeacherClassesResponse,
} from '@beesafe/shared';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { request, segment } from './http.ts';
import { queryKeys } from './query-keys.ts';

/** The signed-in teacher's active classes and the ready-made units she may assign. */
export const teacherClassesQuery = () =>
  queryOptions({
    queryKey: queryKeys.teacherClasses,
    queryFn: ({ signal }) => request<TeacherClassesResponse>('GET', '/teacher/classes', { signal }),
  });

/** Read completion when the teacher opens or returns to this class. */
export const classProgressQuery = (classId: string) =>
  queryOptions({
    queryKey: queryKeys.classProgress(classId),
    queryFn: ({ signal }) =>
      request<ClassProgressResponse>('GET', `/teacher/classes/${segment(classId)}/progress`, { signal }),
    staleTime: 0,
    refetchOnMount: 'always',
  });

/** Assign one ready-made unit and refresh the teacher's class list. */
export function useAssignClassUnit(classId: string) {
  const client = useQueryClient();
  return useMutation({
    meta: { inlineError: true },
    mutationFn: (body: AssignClassUnitRequest) =>
      request<AssignClassUnitResponse>('POST', `/teacher/classes/${segment(classId)}/assignments`, { body }),
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: queryKeys.teacherClasses }),
        client.invalidateQueries({ queryKey: queryKeys.classProgress(classId) }),
      ]);
    },
  });
}
