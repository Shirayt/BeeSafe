import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { sessionQuery } from '../../../api/session.ts';
import { Button } from '../../../components/Button.tsx';
import { pickClass, readLastClass } from '../../../lib/teacher-preferences.ts';
import { ClassPage } from '../classes/ClassPage.tsx';
import { LoadError, Loading, NoClasses } from '../classes/states.tsx';
import { TeacherPage } from '../classes/TeacherPage.tsx';
import { useTeacherClasses } from '../classes/use-teacher-classes.ts';

/** /teacher/classes/:classId: the teacher's home, about one class */
export function TeacherHomePage() {
  const { t } = useTranslation();
  return (
    <ClassPage title={t('dashboard.pageTitle')}>
      {(classroom) => (
        <>
          <h1 className="tw:text-[44px]">
            <bdi>{classroom.name}</bdi>
          </h1>
          {classroom.assignments.length === 0 && (
            <div className="tw:flex tw:flex-col tw:items-start tw:gap-3">
              <p>{t('classAssignments.empty')}</p>
              <Button to={`/teacher/classes/${encodeURIComponent(classroom.id)}/units`}>
                {t('teacherHome.assign')}
              </Button>
            </div>
          )}
        </>
      )}
    </ClassPage>
  );
}

/**
 * /teacher/dashboard, when its loader did not send her to a class: she has none, or her classes could not be loaded
 */
export function TeacherEntryPage() {
  const { t } = useTranslation();
  const classes = useTeacherClasses();
  const playerId = useQuery(sessionQuery()).data?.playerId ?? '';
  const target = classes.data && pickClass(classes.data.classes, readLastClass(playerId));
  if (target) return <Navigate replace to={`/teacher/classes/${encodeURIComponent(target.id)}`} />;
  return (
    <TeacherPage title={t('dashboard.pageTitle')}>
      {classes.data ? (
        <NoClasses />
      ) : classes.isError ? (
        <LoadError
          message={t('classAssignments.loadFailed')}
          retrying={classes.isFetching}
          onRetry={() => void classes.refetch()}
        />
      ) : (
        <Loading />
      )}
    </TeacherPage>
  );
}
