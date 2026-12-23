/**
 * The class's topics (docs/class-topic-alerts.md): the student's device sends the names of a message's topics, never
 * its words; the teacher reads how many students raised each topic, never who.
 */
import { classTopicsOf, type ClassTopicsResponse, type RecordTopicsRequest } from '@beesafe/shared';
import { queryOptions } from '@tanstack/react-query';
import { request, segment } from './http.ts';
import { queryKeys } from './query-keys.ts';

/** GET /api/teacher/classes/:classId/topics, read again each time the teacher opens the class */
export const classTopicsQuery = (classId: string) =>
  queryOptions({
    queryKey: queryKeys.classTopics(classId),
    queryFn: ({ signal }) =>
      request<ClassTopicsResponse>('GET', `/teacher/classes/${segment(classId)}/topics`, { signal }),
    staleTime: 0,
    refetchOnMount: 'always',
  });

/**
 * Finds the topics of a message the student wrote to QueenB, here on the device, and sends only their names. Nothing
 * is sent when it has none. Never throws and never waits: QueenB's reply does not depend on it
 */
export function noteTopicsOf(message: string): void {
  const topics = classTopicsOf(message);
  if (topics.length === 0) return;
  request<undefined>('POST', '/me/topics', { body: { topics } satisfies RecordTopicsRequest }).catch(() => {
    /* A mark that did not arrive is a count one lower: nothing to tell the child */
  });
}
