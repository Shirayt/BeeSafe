import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useUpdateMe } from '../../api/me.ts';
import { useResetUnitProgress } from '../../api/progress.ts';
import { useToast } from '../../components/toast-context.ts';

/** The tools for showing the site: every stage open, starting the unit again, and meeting QueenB again */
export function MapTools({
  unitId,
  allOpen,
  teacher,
}: {
  unitId: string;
  allOpen: boolean;
  teacher: boolean;
}) {
  const { t } = useTranslation();
  const toast = useToast();
  const { mutate: updateMe } = useUpdateMe();
  const { mutate: resetProgress } = useResetUnitProgress();
  return (
    <div className="tools">
      <span>{t('map.tools.label')}</span>
      <button
        type="button"
        id="all"
        aria-pressed={allOpen}
        onClick={() => {
          updateMe({ allStagesOpen: !allOpen });
          toast.show(allOpen ? t('map.tools.inOrder') : t('map.tools.allOpen'));
        }}
      >
        {t('map.tools.openAll')}
      </button>
      <button
        type="button"
        id="reset"
        onClick={() => {
          resetProgress(unitId, {
            onSuccess: () => {
              toast.show(t('map.tools.resetDone'));
            },
          });
        }}
      >
        {t('map.tools.reset')}
      </button>
      <button
        type="button"
        id="reob"
        onClick={() => {
          updateMe({ beeChosen: false });
        }}
      >
        {t('map.tools.meetAgain')}
      </button>
      {teacher && <Link to="/teacher/dashboard">{t('map.tools.teachers')}</Link>}
    </div>
  );
}
