import { Suspense } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { ToastProvider } from '../components/ToastProvider.tsx';
import { LoadingPage } from '../pages/LoadingPage.tsx';
import { SaveErrorToast } from './SaveErrorToast.tsx';

/**
 * Around every page: the toast (also for a change that could not be saved), a fallback while a page's code or
 * data loads, and the scroll put back on Back
 */
export function RootLayout() {
  return (
    <ToastProvider>
      <SaveErrorToast />
      <Suspense fallback={<LoadingPage />}>
        <Outlet />
      </Suspense>
      <ScrollRestoration />
    </ToastProvider>
  );
}
