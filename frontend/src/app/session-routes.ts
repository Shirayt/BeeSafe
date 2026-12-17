import type { SessionResponse } from '@beesafe/shared';
import type { QueryClient } from '@tanstack/react-query';
import { redirect } from 'react-router';
import { sessionQuery } from '../api/session.ts';

export const homeFor = (user: SessionResponse) => (user.role === 'teacher' ? '/teacher/dashboard' : '/');

export async function requirePageSession(client: QueryClient, teacher = false) {
  const session = await client.query({ ...sessionQuery(), staleTime: 10_000 });
  // React Router accepts a thrown redirect Response from a loader.
  // eslint-disable-next-line @typescript-eslint/only-throw-error
  if (session?.addressForm == null) throw redirect('/login');
  // eslint-disable-next-line @typescript-eslint/only-throw-error
  if (teacher && session.role !== 'teacher') throw redirect('/');
  return session;
}
