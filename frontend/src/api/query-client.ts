import { QueryClient } from '@tanstack/react-query';
import { isApiError } from './http.ts';

const MAX_RETRIES = 2;

/* A 4xx is an answer: asking again gets the same one. A network error or a 5xx may pass */
const shouldRetry = (failures: number, error: unknown): boolean =>
  failures < MAX_RETRIES && !(isApiError(error) && error.status >= 400 && error.status < 500);

/** The app's QueryClient: one per app (main.tsx), and a new one in each test */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: shouldRetry,
        /* What the API sends changes only when this player changes it, and every change refreshes it */
        staleTime: 30_000,
      },
      mutations: { retry: false },
    },
  });
}
