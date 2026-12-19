import type { ClassUnit, TeacherClassView } from '@beesafe/shared';
import { useQuery } from '@tanstack/react-query';
import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { sessionQuery } from '../../../api/session.ts';
import { keepLastClass } from '../../../lib/teacher-preferences.ts';
import { ClassNotFound, LoadError, Loading } from './states.tsx';
import { TeacherPage } from './TeacherPage.tsx';
import { useTeacherClasses } from './use-teacher-classes.ts';

export interface ClassPageProps {
  title: string;
  /** The page of this class; `readyUnits` are the units that can be assigned to it */
  children: (classroom: TeacherClassView, readyUnits: ClassUnit[]) => ReactNode;
}

/** A page about the class in the address. It shows only a class of her own, and remembers it as the last one */
export function ClassPage({ title, children }: ClassPageProps) {
  const { t } = useTranslation();
  const { classId } = useParams();
  const classes = useTeacherClasses();
  const playerId = useQuery(sessionQuery()).data?.playerId;
  const classroom = classes.data?.classes.find(({ id }) => id === classId);

  useEffect(() => {
    if (playerId && classroom) keepLastClass(playerId, classroom.id);
  }, [playerId, classroom]);

  return (
    <TeacherPage title={title}>
      {classes.data ? (
        classroom ? (
          children(classroom, classes.data.readyUnits)
        ) : (
          <ClassNotFound />
        )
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
