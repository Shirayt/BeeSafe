import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import type { i18n as I18n } from 'i18next';
import { I18nextProvider } from 'react-i18next';
import type { DataRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { SoundProvider } from '../sound/SoundProvider.tsx';
import { SessionBoundary } from './SessionBoundary.tsx';

export interface AppProps {
  i18n: I18n;
  queryClient: QueryClient;
  router: DataRouter;
}

/** The providers every page needs, around the router. main.tsx makes what it takes; tests make their own */
export function App({ i18n, queryClient, router }: AppProps) {
  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <SessionBoundary />
        <SoundProvider>
          <RouterProvider router={router} />
        </SoundProvider>
      </QueryClientProvider>
    </I18nextProvider>
  );
}
