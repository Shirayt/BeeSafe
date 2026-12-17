import { useQuery, useSuspenseQueries } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { currentUnitQuery, unitsQuery } from '../../api/units.ts';
import { sessionQuery } from '../../api/session.ts';
import { StudentHeader } from '../../components/StudentHeader.tsx';
import { useDailyVisit } from '../../hooks/use-daily-visit.ts';
import { usePageStyles } from '../../hooks/use-page-styles.ts';
import { DEFAULT_LANG } from '../../i18n/languages.ts';
import { isUnitFinished } from '../../lib/finished-units.ts';
import { useBuddyPlace } from '../../queenb/buddy/use-buddy.ts';
import { useBee } from '../../queenb/use-bee.ts';
import { STUDENT_PAGE } from '../../styles/sheets.ts';
import { ClosetCard } from './ClosetCard.tsx';
import mapExtra from './map-extra.css?inline';
import map from './map.css?inline';
import { MapTools } from './MapTools.tsx';
import { Onboarding } from './Onboarding.tsx';
import { OtherUnits } from './OtherUnits.tsx';
import { StagePath } from './StagePath.tsx';
import { UnitCard } from './UnitCard.tsx';
import { stageScores, stageStates, unitsOnMap } from './units-on-map.ts';

const SHEETS = [...STUDENT_PAGE, map, mapExtra];

/** / : the player's current unit and its stages, the way to QueenB's closet, and QueenB herself on the first visit */
export function MapPage() {
  const { t, i18n } = useTranslation();
  const teacher = useQuery({ ...sessionQuery(), enabled: false }).data?.role === 'teacher';
  usePageStyles(SHEETS);
  useDailyVisit();
  useBuddyPlace('map');
  const bee = useBee();
  const { player } = bee;
  const [{ data: listed }, { data: current }] = useSuspenseQueries({
    queries: [unitsQuery(i18n.resolvedLanguage ?? DEFAULT_LANG), currentUnitQuery(player.currentUnitId)],
  });
  const { units, index } = unitsOnMap(listed, current);
  const done = stageScores(bee.scores, current.unit.id);
  const onboarding = !player.beeChosen;

  return (
    <>
      <title>{t('map.pageTitle')}</title>
      <StudentHeader inert={onboarding} />
      <main className="wrap" inert={onboarding}>
        <UnitCard view={current} index={index} doneCount={done.size} />
        <StagePath
          unitId={current.unit.id}
          states={stageStates(done, player.allStagesOpen)}
          done={done}
          look={bee.look}
          finished={isUnitFinished(bee.scores, current.unit.id)}
          allOpen={player.allStagesOpen}
        />
        <ClosetCard bee={bee} />
        <OtherUnits units={units} currentId={current.unit.id} scores={bee.scores} />
        <MapTools unitId={current.unit.id} allOpen={player.allStagesOpen} teacher={teacher} />
      </main>
      {onboarding && <Onboarding bee={bee} teacher={teacher} />}
    </>
  );
}
