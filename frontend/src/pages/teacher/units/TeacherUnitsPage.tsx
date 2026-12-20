import { useTranslation } from 'react-i18next';
import { ClassPage } from '../classes/ClassPage.tsx';
import { AssignUnitCard } from './AssignUnitCard.tsx';

/** /teacher/classes/:classId/units: assigning a ready-made unit to this class, and who finished what */
export function TeacherUnitsPage() {
  const { t } = useTranslation();
  return (
    <ClassPage title={t('teacherUnits.pageTitle')}>
      {(classroom, readyUnits) => (
        <>
          <h1 className="tw:mb-5 tw:text-[44px]">{t('teacherUnits.title')}</h1>
          <div className="tw:max-w-3xl">
            {/* Keyed by the class, so what was chosen for one is not carried to another */}
            <AssignUnitCard key={classroom.id} classroom={classroom} units={readyUnits} />
          </div>
        </>
      )}
    </ClassPage>
  );
}
