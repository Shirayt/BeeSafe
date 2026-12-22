import { useTranslation } from 'react-i18next';
import { PageTitle } from '../../../components/Heading.tsx';
import { ClassPage } from '../classes/ClassPage.tsx';
import { AssignUnitCard } from './AssignUnitCard.tsx';
import { ClassProgress } from './ClassProgress.tsx';

/** /teacher/classes/:classId/units: assigning a ready-made unit to this class, and who finished what, side by side
    when there is room */
export function TeacherUnitsPage() {
  const { t } = useTranslation();
  return (
    <ClassPage title={t('teacherUnits.pageTitle')}>
      {(classroom, readyUnits) => (
        <>
          <PageTitle className="tw:mb-5">{t('teacherUnits.title')}</PageTitle>
          <div className="tw:flex tw:flex-wrap tw:items-start tw:gap-6">
            <div className="tw:min-w-0 tw:flex-[1_1_380px]">
              {/* Keyed by the class, so what was chosen for one is not carried to another */}
              <AssignUnitCard key={classroom.id} classroom={classroom} units={readyUnits} />
            </div>
            {classroom.assignments.length > 0 && (
              <div className="tw:min-w-0 tw:flex-[999_1_560px]">
                <ClassProgress classroom={classroom} />
              </div>
            )}
          </div>
        </>
      )}
    </ClassPage>
  );
}
