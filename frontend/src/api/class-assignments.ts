import type {
  AssignClassUnitRequest,
  AssignClassUnitResponse,
  TeacherClassesResponse,
} from '@beesafe/shared';
import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query';
import { request, segment } from './http.ts';
import { queryKeys } from './query-keys.ts';

export const teacherClassesQuery = () =>
  queryOptions({
    queryKey: queryKeys.teacherClasses,
    queryFn: ({ signal }) => request<TeacherClassesResponse>('GET', '/teacher/classes', { signal }),
  });

export function useAssignClassUnit(classId: string) {
  const client = useQueryClient();
  return useMutation({
    meta: { inlineError: true },
    mutationFn: (body: AssignClassUnitRequest) =>
      request<AssignClassUnitResponse>('POST', `/teacher/classes/${segment(classId)}/assignments`, { body }),
    onSuccess: () => client.invalidateQueries({ queryKey: queryKeys.teacherClasses }),
  });
}
