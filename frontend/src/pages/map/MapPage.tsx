import type { UnitViewV5 } from '@beesafe/shared';
import { domAnimation, LazyMotion, m, MotionConfig } from 'motion/react';
import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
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
import { UnitCard, UnitsCard } from './UnitCard.tsx';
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

/* How far under the top of the screen the side column is held while the page scrolls */
const SIDE_MARGIN = 16;

/**
 * The side column on a wide screen is held in sight as the page scrolls (map.css). A column taller than the screen,
 * with many units, would hide its end: it goes up with the page until its end is in sight, 16px over the bottom of the
 * screen, and is held there. Measured again as the column or the window changes size; on a phone nothing uses it
 */
function useSideTop(side: RefObject<HTMLDivElement | null>): void {
  useLayoutEffect(() => {
    const element = side.current;
    if (!element) return undefined;
    const measure = () => {
      const top = Math.min(SIDE_MARGIN, window.innerHeight - element.offsetHeight - SIDE_MARGIN);
      element.style.setProperty('--side-top', `${String(top)}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [side]);
}

/* Only the opacity: a map that also moved would be measured in the wrong place (useTrail, use-show-current) */
const FADE = { duration: 0.28, ease: 'easeOut' } as const;

/**
 * The units, QueenB's house, the unit's card and the map under it, in one page that scrolls. The units stay as they
 * are when another one is chosen, with the focus among them; the map is keyed by the unit, so it starts fresh and
 * fades in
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
  const sideRef = useRef<HTMLDivElement>(null);
  useSideTop(sideRef);
  if (!switched && current.unit.id !== openedWith) setSwitched(true);
  return (
    <>
      {/* On a wide screen, the column beside the map: QueenB's house over the units, in sight as the page scrolls. On a
          phone its two parts take their places in the page's one column, the units at the top of the unit's card and
          the house under it (map.css) */}
      <div className="side" ref={sideRef}>
        {!teacher && (
          <UnitsCard units={units} currentId={current.unit.id} scores={scores} doneBefore={before} />
        )}
        <QueenHouse bee={bee} />
      </div>
      <UnitCard current={current} scores={scores} drip={teacher} />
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
