import { useQuery } from '@tanstack/react-query';
import { sessionQuery } from '../api/session.ts';
import { Suspense } from 'react';
import { Navigate, Outlet, ScrollRestoration, useLocation } from 'react-router';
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
  const session = useQuery(sessionQuery());
  const { pathname } = useLocation();
  if (session.data === null)
    return (
      <Navigate replace to={pathname.includes('/stages/') ? '/login?expired=game' : '/login?expired=1'} />
    );
  if (!session.data) return <LoadingPage />;
  if (session.data.addressForm === null) return <Navigate replace to="/login" />;
  if (pathname.startsWith('/teacher/') && session.data.role !== 'teacher') return <Navigate replace to="/" />;
  return (
    <ToastProvider key={session.data.playerId}>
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
