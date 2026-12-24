import type { QueryClient } from '@tanstack/react-query';
import type { i18n as I18n } from 'i18next';
import { createBrowserRouter, data, redirect, type RouteObject } from 'react-router';
import { teacherClassesQuery } from '../api/class-assignments.ts';
import { meQuery } from '../api/me.ts';
import { sessionQuery } from '../api/session.ts';
import { scoresQuery, stageStateQuery } from '../api/progress.ts';
import { unitQuery } from '../api/units.ts';
import { contentLangOf } from '../i18n/content-lang.ts';
import { teacherLangFor } from '../i18n/teacher-lang.ts';
import { isUnitFinished } from '../lib/finished-units.ts';
import { pickClass, readLastClass } from '../lib/teacher-preferences.ts';
import { requirePageSession } from './session-routes.ts';
import { RouteErrorPage } from '../pages/ErrorPage.tsx';
import { LoadingPage } from '../pages/LoadingPage.tsx';
import { NotFoundPage } from '../pages/NotFoundPage.tsx';
import { parseStageNumber, stagePageFor, stageStateKeyOf } from '../pages/stage/stage-pages.ts';
import { RootLayout } from './RootLayout.tsx';

/* Every page is loaded the first time it is opened, so each is its own bundle */

/**
 * The app's routes. The loaders fetch through `queryClient`, so a page finds its data in the cache; content in the
 * language of `i18n` at the time, as the page asks for it
 */
export function createRoutes(queryClient: QueryClient, i18n: I18n): RouteObject[] {
  const lang = () => contentLangOf(i18n);
  /* A failure is not thrown in a loader: it shows when the page reads the query, on the error page */
  const ignore = () => undefined;
  /* The player and the scores, which the student pages need, start loading together with the page's code */
  const loadPlayer = async () => {
    await Promise.all([
      queryClient.query(meQuery()).catch(ignore),
      queryClient.query(scoresQuery()).catch(ignore),
    ]);
    return null;
  };
  const signedIn = () => requirePageSession(queryClient);
  const teacher = () => requirePageSession(queryClient, true);
  const teacherLang = ({ playerId }: { playerId: string }) => teacherLangFor(playerId, lang());
  const loadClasses = async () => {
    const session = await teacher();
    await queryClient.query(teacherClassesQuery(teacherLang(session))).catch(ignore);
    return null;
  };
  const loadGameProfile = async () => {
    await signedIn();
    return loadPlayer();
  };
  return [
    {
      path: '/login',
      ErrorBoundary: RouteErrorPage,
      HydrateFallback: LoadingPage,
      lazy: { Component: async () => (await import('../pages/login/LoginPage.tsx')).LoginPage },
    },
    {
      path: '/account',
      ErrorBoundary: RouteErrorPage,
      HydrateFallback: LoadingPage,
      lazy: { Component: async () => (await import('../pages/account/AccountPage.tsx')).AccountPage },
    },
    {
      /* QueenB's welcome, before the first map. Outside RootLayout: it comes before the way to be spoken to is
         chosen, and her chat bee is not on it */
      path: '/welcome',
      ErrorBoundary: RouteErrorPage,
      HydrateFallback: LoadingPage,
      loader: async () => {
        const session = await queryClient.query({ ...sessionQuery(), staleTime: 10_000 }).catch(ignore);
        // eslint-disable-next-line @typescript-eslint/only-throw-error
        if (session === null) throw redirect('/login');
        return loadPlayer();
      },
      lazy: { Component: async () => (await import('../pages/welcome/WelcomePage.tsx')).WelcomePage },
    },
    {
      path: '/',
      Component: RootLayout,
      ErrorBoundary: RouteErrorPage,
      HydrateFallback: LoadingPage,
      children: [
        {
          index: true,
          loader: loadGameProfile,
          lazy: { Component: async () => (await import('../pages/map/MapPage.tsx')).MapPage },
        },
        {
          path: 'closet',
          loader: loadGameProfile,
          lazy: { Component: async () => (await import('../pages/closet/ClosetPage.tsx')).ClosetPage },
        },
        {
          path: 'units/:unitId/stages/:n',
          /* A stage that does not exist is not found before anything loads; the unit is loaded before the page
             shows, and a unit that does not exist is not found either (an ApiError 404, see RouteErrorPage) */
          loader: async ({ params }) => {
            const session = await signedIn();
            const stage = parseStageNumber(params.n);
            const { unitId } = params;
            if (stage === null || unitId === undefined) throw data(null, { status: 404 });
            /* The cached unit when there is one (units do not change once saved), else the API's; then what its
               stage page saved, if it saves something. The player and the scores, for QueenB, load with them */
            const loadUnit = async () => {
              await queryClient.query({
                ...unitQuery(unitId, lang()),
                staleTime: session.role === 'student' ? 0 : 'static',
              });
              const key = stageStateKeyOf(stagePageFor(stage));
              if (key) await queryClient.query(stageStateQuery(unitId, key)).catch(ignore);
            };
            await Promise.all([loadUnit(), loadPlayer()]);
            return null;
          },
          lazy: { Component: async () => (await import('../pages/stage/StageRoute.tsx')).StageRoute },
        },
        {
          path: 'units/:unitId/certificate',
          loader: async ({ params }) => {
            const session = await signedIn();
            const { unitId } = params;
            if (unitId === undefined) throw data(null, { status: 404 });
            const [, player, scores] = await Promise.all([
              queryClient.query({
                ...unitQuery(unitId, lang()),
                staleTime: session.role === 'student' ? 0 : 'static',
              }),
              queryClient.query(meQuery()),
              queryClient.query(scoresQuery()),
            ]);
            if (!player.allStagesOpen && !isUnitFinished(scores, unitId)) return redirect('/');
            return null;
          },
          lazy: {
            Component: async () => (await import('../pages/certificate/CertificatePage.tsx')).CertificatePage,
          },
        },
        {
          /* The teacher pages, in the teacher's own language */
          lazy: { Component: async () => (await import('./TeacherLayout.tsx')).TeacherLayout },
          children: [
            {
              path: 'teacher/create-unit',
              loader: teacher,
              lazy: {
                Component: async () => (await import('../pages/teacher/CreateUnitPage.tsx')).CreateUnitPage,
              },
            },
            {
              path: 'teacher/dashboard',
              /* The address of the teacher's home: her last class, else her first. With none, the page says so */
              loader: async () => {
                const session = await teacher();
                const classes = await queryClient
                  .query(teacherClassesQuery(teacherLang(session)))
                  .catch(ignore);
                const target = classes && pickClass(classes.classes, readLastClass(session.playerId));
                return target ? redirect(`/teacher/classes/${encodeURIComponent(target.id)}`) : null;
              },
              lazy: {
                Component: async () =>
                  (await import('../pages/teacher/home/TeacherHomePage.tsx')).TeacherEntryPage,
              },
            },
            {
              path: 'teacher/classes/:classId',
              loader: loadClasses,
              lazy: {
                Component: async () =>
                  (await import('../pages/teacher/home/TeacherHomePage.tsx')).TeacherHomePage,
              },
            },
            {
              path: 'teacher/classes/:classId/units',
              loader: loadClasses,
              lazy: {
                Component: async () =>
                  (await import('../pages/teacher/units/TeacherUnitsPage.tsx')).TeacherUnitsPage,
              },
            },
            {
              path: 'teacher/classes/:classId/lessons/new',
              loader: loadClasses,
              lazy: {
                Component: async () =>
                  (await import('../pages/teacher/lessons/NewLessonPage.tsx')).NewLessonPage,
              },
            },
            {
              path: 'teacher/classes/:classId/lessons/:lessonId',
              loader: loadClasses,
              lazy: {
                Component: async () => (await import('../pages/teacher/lessons/LessonPage.tsx')).LessonPage,
              },
            },
            {
              path: 'teacher/classes/:classId/students',
              loader: loadClasses,
              lazy: {
                Component: async () =>
                  (await import('../pages/teacher/students/StudentsPage.tsx')).StudentsPage,
              },
            },
          ],
        },
        { path: '*', loader: signedIn, Component: NotFoundPage },
      ],
    },
  ];
}

export const createAppRouter = (queryClient: QueryClient, i18n: I18n) =>
  createBrowserRouter(createRoutes(queryClient, i18n));
