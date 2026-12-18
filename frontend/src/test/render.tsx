// Rendering for the app's tests, inside the same providers as the app, each test with its own
import { http, HttpResponse } from 'msw';
import { server } from './server.ts';
import type { UserRole } from '@beesafe/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { I18nextProvider } from 'react-i18next';
import { createMemoryRouter, MemoryRouter } from 'react-router';
import { App } from '../app/App.tsx';
import { createRoutes } from '../app/routes.tsx';
import { ToastProvider } from '../components/ToastProvider.tsx';
import { createI18n } from '../i18n/i18n.ts';
import { DEFAULT_LANG } from '../i18n/languages.ts';
import { SoundProvider } from '../sound/SoundProvider.tsx';

/* No retries and no cache between tests, so a test sees exactly what its own requests gave */
export const testQueryClient = () =>
  new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });

export interface ProvidersOptions {
  lang?: string;
  queryClient?: QueryClient;
  role?: UserRole;
}

/** A component inside the app's providers and a router at `/` */
export function renderWithProviders(
  ui: ReactElement,
  { lang = DEFAULT_LANG, queryClient = testQueryClient() }: ProvidersOptions = {},
): RenderResult & { queryClient: QueryClient } {
  const i18n = createI18n({ lng: lang });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <SoundProvider>
          <ToastProvider>
            <MemoryRouter>{children}</MemoryRouter>
          </ToastProvider>
        </SoundProvider>
      </QueryClientProvider>
    </I18nextProvider>
  );
  return Object.assign(render(ui, { wrapper }), { queryClient });
}

/** The whole app at `path`, with its real routes */
export function renderApp(
  path: string,
  { lang = DEFAULT_LANG, queryClient = testQueryClient(), role = 'teacher' }: ProvidersOptions = {},
) {
  if (!path.startsWith('/login') && !path.startsWith('/account'))
    server.use(
      http.get('/api/auth/session', () =>
        HttpResponse.json({
          playerId: 'test-player',
          displayName: role === 'teacher' ? 'Teacher' : 'Student',
          role,
          addressForm: 'neutral',
        }),
      ),
    );
  const i18n = createI18n({ lng: lang });
  const router = createMemoryRouter(createRoutes(queryClient, i18n), { initialEntries: [path] });
  return Object.assign(render(<App i18n={i18n} queryClient={queryClient} router={router} />), { router });
}
