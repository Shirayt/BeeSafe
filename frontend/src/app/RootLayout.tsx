import { Suspense } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { BuddyProvider } from '../queenb/buddy/BuddyProvider.tsx';
import { LazyBuddy } from '../queenb/buddy/LazyBuddy.tsx';
import { ToastProvider } from '../components/ToastProvider.tsx';
import { LoadingPage } from '../pages/LoadingPage.tsx';
import { SaveErrorToast } from './SaveErrorToast.tsx';

/**
 * Around every page: the toast (also for a change that could not be saved), a fallback while a page's code or
 * data loads, QueenB's chat bee (loaded after the first page that has her), and the scroll put back on Back
 */
export function RootLayout() {
  return (
    <ToastProvider>
      <BuddyProvider>
        <SaveErrorToast />
        <Suspense fallback={<LoadingPage />}>
          <Outlet />
        </Suspense>
        <LazyBuddy />
        <ScrollRestoration />
      </BuddyProvider>
    </ToastProvider>
  );
}
