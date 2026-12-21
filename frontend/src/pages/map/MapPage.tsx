import type { UnitViewV5 } from '@beesafe/shared';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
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
  const { t } = useTranslation();
  const teacher = useQuery({ ...sessionQuery(), enabled: false }).data?.role === 'teacher';
  usePageStyles(SHEETS);
  useDailyVisit();
  useBuddyPlace('map');
  const bee = useBee();
  const { player } = bee;
  const onboarding = !player.beeChosen;

  return (
    <>
      <title>{t('map.pageTitle')}</title>
      <StudentHeader inert={onboarding} />
      <main className="wrap" inert={onboarding}>
        {teacher ? <TeacherMap bee={bee} /> : <AssignedMap bee={bee} />}
      </main>
      {onboarding && <Onboarding bee={bee} teacher={teacher} />}
    </>
  );
}

type MapBee = ReturnType<typeof useBee>;

function AssignedMap({ bee }: { bee: MapBee }) {
  const { t, i18n } = useTranslation();
  const { data: units } = useSuspenseQuery(unitsQuery(i18n.resolvedLanguage ?? DEFAULT_LANG));
  const current = units.find(({ unit }) => unit.id === bee.player.currentUnitId) ?? units[0];
  if (!current)
    return (
      <section className="unit box">
        <h1>{t('map.empty.title')}</h1>
        <p>{t('map.empty.text')}</p>
      </section>
    );
  return <UnitMap bee={bee} listed={units} current={current} teacher={false} />;
}

function TeacherMap({ bee }: { bee: MapBee }) {
  const { i18n } = useTranslation();
  const lang = i18n.resolvedLanguage ?? DEFAULT_LANG;
  const { data: listed } = useSuspenseQuery(unitsQuery(lang));
  const { data: current } = useSuspenseQuery(currentUnitQuery(bee.player.currentUnitId, lang));
  return <UnitMap bee={bee} listed={listed} current={current} teacher />;
}

function UnitMap({
  bee,
  listed,
  current,
  teacher,
}: {
  bee: MapBee;
  listed: UnitViewV5[];
  current: UnitViewV5;
  teacher: boolean;
}) {
  const { player, scores, look } = bee;
  const { units, index } = unitsOnMap(listed, current);
  const done = stageScores(scores, current.unit.id);
  return (
    <>
      <UnitCard view={current} index={index} doneCount={done.size} />
      <StagePath
        unitId={current.unit.id}
        states={stageStates(done, player.allStagesOpen)}
        done={done}
        look={look}
        finished={isUnitFinished(scores, current.unit.id)}
        allOpen={player.allStagesOpen}
      />
      <ClosetCard bee={bee} />
      <OtherUnits
        units={units}
        currentId={current.unit.id}
        scores={scores}
        hidden={teacher || units.length < 2}
      />
      <MapTools unitId={current.unit.id} allOpen={player.allStagesOpen} teacher={teacher} />
    </>
  );
}
