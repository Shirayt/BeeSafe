import { STAGE_COUNT, STAGES, type StageNumber } from '@beesafe/shared';
import { m } from 'motion/react';
import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useToast } from '../../components/toast-context.ts';
import { useContent } from '../../content/content.ts';
import { useLangAttributes } from '../../i18n/lang-attributes.ts';
import type { Expression } from '../../queenb/drawing.ts';
import type { FullLook } from '../../queenb/items.ts';
import { QueenB } from '../../queenb/QueenB.tsx';
import { certificatePath, stagePath } from '../stage/stage-pages.ts';
import { CupIcon, DoneIcon, LockIcon, PlayIcon } from './map-icons.tsx';
import { StageIcon } from './StageIcon.tsx';
import { StageCell } from './StageCell.tsx';
import type { StageState } from './units-on-map.ts';
import { useShowCurrent } from './use-show-current.ts';

export interface StagePathProps {
  unitId: string;
  states: readonly StageState[];
  /** The best XP of each stage done */
  done: ReadonlyMap<StageNumber, number>;
  /** The stages finished since the map was last seen, which play their change once */
  fresh: ReadonlySet<StageNumber>;
  look: FullLook;
  /** Every stage is done: the certificate opens */
  finished: boolean;
  /** The switch that opens every stage opens the certificate too */
  allOpen: boolean;
}

/* How far the flight swings out, as a part of the step to the side, unless the page's style says (--swing, map.css) */
const SWING = 0.6;

/**
 * The bee's flight behind the cells: out of the bottom of each one, around through the open sky at its side, and into
 * the side of the next one under it. Where the cells are close together it swings out by part of the way to the next
 * one to be seen; where they are far apart (a wide screen) it needs less. Measured after layout, and again whenever
 * the path or a row changes size
 */
function useTrail(path: RefObject<HTMLDivElement | null>): string | null {
  const [trail, setTrail] = useState<string | null>(null);
  useLayoutEffect(() => {
    const element = path.current;
    if (!element) return undefined;
    const measure = () => {
      const box = element.getBoundingClientRect();
      const points = [...element.querySelectorAll('.node')].map((node) => {
        const r = node.getBoundingClientRect();
        return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top] as const;
      });
      const [first, ...rest] = points;
      if (!first || rest.length === 0) {
        setTrail(null);
        return;
      }
      const styled = parseFloat(getComputedStyle(element).getPropertyValue('--swing'));
      const swing = Number.isFinite(styled) ? styled : SWING;
      let d = `M${String(first[0])},${String(first[1])}`;
      let [x0, y0] = first;
      for (const [x1, y1] of rest) {
        const out = x0 - (x1 - x0) * swing;
        d += ` C${String(x0)},${String((y0 + y1) / 2)} ${String(out)},${String(y1)} ${String(x1)},${String(y1)}`;
        [x0, y0] = [x1, y1];
      }
      setTrail(d);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    for (const row of element.querySelectorAll('.row')) observer.observe(row);
    return () => {
      observer.disconnect();
    };
  }, [path]);
  return trail;
}

/* The shake of the certificate, which is not a stage: it has no number of its own */
const CERTIFICATE_STOP = STAGE_COUNT + 1;

/* The bee waits for the next stage to open, then flies down to it from the one just finished, above it */
const FLIGHT = { duration: 1, delay: 1.1, ease: [0.4, 0, 0.2, 1] } as const;

/** QueenB beside the stop that is next, with her line */
function Companion({
  look,
  expression,
  line,
  arrives,
}: {
  look: FullLook;
  expression: Expression;
  line: string | undefined;
  arrives: boolean;
}) {
  const { lang } = useContent('queenb');
  return (
    <m.span
      className="buddy"
      initial={arrives ? { opacity: 0, y: -110 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={FLIGHT}
    >
      <span className="say" {...useLangAttributes(lang)}>
        {line}
      </span>
      <span className="mascot qbm">
        <QueenB look={look} expression={expression} />
      </span>
    </m.span>
  );
}

/**
 * The unit's stages as cells of honeycomb, from the first one at the top down to the certificate, in the order they
 * are played: each one opens its stage, or shakes when it is still locked
 */
export function StagePath({ unitId, states, done, fresh, look, finished, allOpen }: StagePathProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const navigate = useNavigate();
  const { data: stages, lang } = useContent('stages');
  const { data: lines } = useContent('queenb');
  const contentLang = useLangAttributes(lang);
  const pathRef = useRef<HTMLDivElement>(null);
  const trail = useTrail(pathRef);
  const [shaking, setShaking] = useState<number | null>(null);
  const certificateOpen = finished || allOpen;
  const progressed = fresh.size > 0;

  useShowCurrent(pathRef, progressed);

  const stopShaking = () => {
    setShaking(null);
  };
  const refuse = (stop: number, why: string) => {
    setShaking(stop);
    toast.show(why);
  };

  const lockedStatus = (
    <>
      <LockIcon />
      {t('map.stage.locked')}
    </>
  );

  return (
    <div className="path" id="path" ref={pathRef}>
      <svg className="road" id="road" aria-hidden="true">
        {trail && <path d={trail} />}
      </svg>
      {STAGES.map(({ n, gameId }, i) => {
        const stage = stages[i];
        if (!stage) return null;
        const state = states[i] ?? 'locked';
        const xp = done.get(n);
        return (
          <div className="row" key={n}>
            <StageCell
              state={state}
              justDone={fresh.has(n)}
              justOpened={state === 'current' && progressed}
              shaking={shaking === n}
              onShakeEnd={stopShaking}
              onClick={() => {
                if (state === 'locked') refuse(n, t('map.stage.lockedToast'));
                else void navigate(stagePath(unitId, n));
              }}
              label={[
                state === 'current' && t('map.stage.start'),
                t('map.stage.label', { n, name: stage.name }),
                state === 'done' ? t('map.stage.done') : state === 'locked' && t('map.stage.locked'),
              ]
                .filter(Boolean)
                .join(' · ')}
              icon={<StageIcon game={gameId} />}
              title={`${String(n)}. ${stage.name}`}
              detail={[stage.goal, stage.game]}
              textLang={contentLang}
              status={
                state === 'locked' ? (
                  lockedStatus
                ) : state === 'done' ? (
                  <>
                    <DoneIcon />
                    <span dir="ltr">+{xp} XP</span>
                  </>
                ) : (
                  <>
                    <PlayIcon />
                    {state === 'current' && t('map.stage.start')}
                  </>
                )
              }
            />
            {state === 'current' && (
              <Companion look={look} expression="happy" line={lines.mapLines[i]} arrives={progressed} />
            )}
          </div>
        );
      })}
      <div className="row">
        <StageCell
          state={certificateOpen ? (finished ? 'current' : 'open') : 'locked'}
          justOpened={finished && progressed}
          shaking={shaking === CERTIFICATE_STOP}
          onShakeEnd={stopShaking}
          onClick={() => {
            if (certificateOpen) void navigate(certificatePath(unitId));
            else refuse(CERTIFICATE_STOP, t('app.certificate.locked'));
          }}
          label={
            certificateOpen
              ? t('app.certificate.name')
              : `${t('app.certificate.name')} · ${t('map.stage.locked')}`
          }
          icon={<CupIcon />}
          title={t('app.certificate.name')}
          status={certificateOpen ? <PlayIcon /> : lockedStatus}
        />
        {finished && (
          <Companion look={look} expression="joy" line={lines.unitFinished} arrives={progressed} />
        )}
      </div>
    </div>
  );
}
