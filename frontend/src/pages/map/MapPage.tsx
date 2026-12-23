import type { UnitViewV5 } from '@beesafe/shared';
import { domAnimation, LazyMotion, m, MotionConfig } from 'motion/react';
import { useState } from 'react';
import { useQuery, useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Navigate } from 'react-router';
import { currentUnitQuery, unitsQuery } from '../../api/units.ts';
import { sessionQuery } from '../../api/session.ts';
import { StudentHeader } from '../../components/StudentHeader.tsx';
import { useDailyVisit } from '../../hooks/use-daily-visit.ts';
import { usePageStyles } from '../../hooks/use-page-styles.ts';
import { DEFAULT_LANG } from '../../i18n/languages.ts';
import { isUnitFinished } from '../../lib/finished-units.ts';
import { useBuddyPlace } from '../../queenb/buddy/use-buddy.ts';
import { useBee } from '../../queenb/use-bee.ts';
import { Sky } from '../../components/SkyDecor.tsx';
import { SKY_PAGE, sheets } from '../../styles/sheets.ts';
import map from './map.css?inline';
import { MapTools } from './MapTools.tsx';
import { QueenHouse } from './QueenHouse.tsx';
import { StagePath } from './StagePath.tsx';
import { UnitCard } from './UnitCard.tsx';
import { stageScores, stageStates, unitsOnMap } from './units-on-map.ts';
import { useNewlyDone } from './use-newly-done.ts';

const SHEETS = [...SKY_PAGE, sheets.skyScope, map];

/** / : the player's units, QueenB's house (the way to her closet, which the header has too) and the current unit's
    stages. A player who has not met QueenB yet meets her first, on /welcome */
export function MapPage() {
  const { t } = useTranslation();
  const session = useQuery({ ...sessionQuery(), enabled: false }).data;
  const teacher = session?.role === 'teacher';
  /* The student's own name, as her account has it */
  const name = session?.displayName.trim();
  usePageStyles(SHEETS);
  useDailyVisit();
  useBuddyPlace('map');
  const bee = useBee();
  const { player } = bee;

  if (!player.beeChosen) return <Navigate to="/welcome" replace />;
  return (
    <div className="home">
      <title>{t('map.pageTitle')}</title>
      <Sky />
      <StudentHeader />
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="user">
          <main className="wrap">
            {!teacher && name && <p className="hello">{t('map.hello', { name })}</p>}
            {teacher ? <TeacherMap bee={bee} /> : <AssignedMap bee={bee} />}
          </main>
        </MotionConfig>
      </LazyMotion>
    </div>
  );
}

type MapBee = ReturnType<typeof useBee>;

function AssignedMap({ bee }: { bee: MapBee }) {
  const { t, i18n } = useTranslation();
  const { data: units } = useSuspenseQuery(unitsQuery(i18n.resolvedLanguage ?? DEFAULT_LANG));
  const current = units.find(({ unit }) => unit.id === bee.player.currentUnitId) ?? units[0];
  if (!current)
    return (
      <section className="unit is-empty">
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

/* Only the opacity: a map that also moved would be measured in the wrong place (useTrail, use-show-current) */
const FADE = { duration: 0.28, ease: 'easeOut' } as const;

/**
 * The unit's card, QueenB's house, and the map under them, in one page that scrolls. The card stays as it is when another unit is chosen,
 * with the focus in its row; the map is keyed by the unit, so it starts fresh and fades in
 */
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
  const units = unitsOnMap(listed, current);
  const done = stageScores(scores, current.unit.id);
  const { fresh, before } = useNewlyDone(current.unit.id, done);
  const [openedWith] = useState(current.unit.id);
  const [switched, setSwitched] = useState(false);
  if (!switched && current.unit.id !== openedWith) setSwitched(true);
  return (
    <>
      <UnitCard units={units} current={current} scores={scores} canSwitch={!teacher} doneBefore={before} />
      {/* On a wide screen, the room beside the units down the whole page, where the house stays in sight (map.css) */}
      <div className="house-rail">
        <QueenHouse bee={bee} />
      </div>
      <m.div
        className="unit-map"
        key={current.unit.id}
        initial={switched && { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={FADE}
      >
        <StagePath
          unitId={current.unit.id}
          states={stageStates(done, player.allStagesOpen)}
          done={done}
          fresh={fresh}
          look={look}
          finished={isUnitFinished(scores, current.unit.id)}
          allOpen={player.allStagesOpen}
        />
        <MapTools unitId={current.unit.id} allOpen={player.allStagesOpen} teacher={teacher} />
      </m.div>
    </>
  );
}
