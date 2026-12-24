import type { ClassInsightsResponse } from '@beesafe/shared';
import { queryOptions } from '@tanstack/react-query';
import { request, segment } from './http.ts';
import { queryKeys } from './query-keys.ts';

/**
 * What the counts of a class say to its teacher, read when she opens or returns to it. Its key is under the class's
 * progress, so what refreshes the progress (useAssignClassUnit) refreshes the insights too
 */
export const classInsightsQuery = (classId: string) =>
  queryOptions({
    queryKey: [...queryKeys.classProgress(classId), 'insights'] as const,
    queryFn: ({ signal }) =>
      request<ClassInsightsResponse>('GET', `/teacher/classes/${segment(classId)}/insights`, { signal }),
    staleTime: 0,
    refetchOnMount: 'always',
  });
