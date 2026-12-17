import type {
  AssignClassUnitRequest,
  AssignClassUnitResponse,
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

/** Assign one ready-made unit and refresh the teacher's class list. */
export function useAssignClassUnit(classId: string) {
  const client = useQueryClient();
  return useMutation({
    meta: { inlineError: true },
    mutationFn: (body: AssignClassUnitRequest) =>
      request<AssignClassUnitResponse>('POST', `/teacher/classes/${segment(classId)}/assignments`, { body }),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.teacherClasses }),
  });
}
