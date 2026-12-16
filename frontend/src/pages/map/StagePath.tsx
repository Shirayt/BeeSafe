import { STAGE_COUNT, type StageNumber } from '@beesafe/shared';
import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { useToast } from '../../components/toast-context.ts';
import { useContent } from '../../content/content.ts';
import { useLangAttributes } from '../../i18n/lang-attributes.ts';
import type { FullLook } from '../../queenb/items.ts';
import { QueenB } from '../../queenb/QueenB.tsx';
import { CupIcon, DoneIcon, LockIcon, PlayIcon } from './map-icons.tsx';
import { certificatePath, stagePath } from '../stage/stage-pages.ts';
import { stageOffset, type StageState } from './units-on-map.ts';

export interface StagePathProps {
  unitId: string;
  states: readonly StageState[];
  /** The best XP of each stage done */
  done: ReadonlyMap<StageNumber, number>;
  look: FullLook;
  /** Every stage is done: the certificate opens */
  finished: boolean;
  /** The switch that opens every stage opens the certificate too */
  allOpen: boolean;
}

/**
 * The road behind the stages: a curve through the middle of every stage's button, measured after layout and
 * again whenever the path or a row changes size (a row grows when QueenB moves to it)
 */
function useRoad(path: RefObject<HTMLDivElement | null>): string | null {
  const [road, setRoad] = useState<string | null>(null);
  useLayoutEffect(() => {
    const element = path.current;
    if (!element) return undefined;
    const measure = () => {
      const box = element.getBoundingClientRect();
      const points = [...element.querySelectorAll('.node')].map((node) => {
        const r = node.getBoundingClientRect();
        return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - 4 - box.top] as const;
      });
      const [first, ...rest] = points;
      if (!first || rest.length === 0) {
        setRoad(null);
        return;
      }
      let d = `M${String(first[0])},${String(first[1])}`;
      let [x0, y0] = first;
      for (const [x1, y1] of rest) {
        const my = (y0 + y1) / 2;
        d += ` C${String(x0)},${String(my)} ${String(x1)},${String(my)} ${String(x1)},${String(y1)}`;
        [x0, y0] = [x1, y1];
      }
      setRoad(d);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    for (const row of element.querySelectorAll('.row')) observer.observe(row);
    return () => {
      observer.disconnect();
    };
  }, [path]);
  return road;
}

/* The shake of the cup stop, which is not a stage: it has no number of its own */
const CERTIFICATE_STOP = STAGE_COUNT + 1;

/** The unit's stages as a winding path: each one opens its stage, or shakes when it is still locked */
export function StagePath({ unitId, states, done, look, finished, allOpen }: StagePathProps) {
  const { t } = useTranslation();
  const toast = useToast();
  const navigate = useNavigate();
  const { data: stages, lang } = useContent('stages');
  const { data: lines } = useContent('queenb');
  const contentLang = useLangAttributes(lang);
  const pathRef = useRef<HTMLDivElement>(null);
  const road = useRoad(pathRef);
  const [shaking, setShaking] = useState<number | null>(null);
  const certificateOpen = finished || allOpen;

  return (
    <div className="path" id="path" ref={pathRef}>
      <svg className="road" id="road" aria-hidden="true">
        {road && (
          <>
            <path d={road} fill="none" stroke="var(--line)" strokeWidth="16" strokeLinecap="round" />
            <path
              d={road}
              fill="none"
              stroke="var(--card)"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray="2 16"
            />
          </>
        )}
      </svg>
      {stages.slice(0, STAGE_COUNT).map((stage, i) => {
        const n = (i + 1) as StageNumber;
        const state = states[i] ?? 'locked';
        const open = state !== 'locked';
        const xp = done.get(n);
        const label = [
          state === 'current' && t('map.stage.start'),
          t('map.stage.label', { n, name: stage.name }),
          state === 'done' ? t('map.stage.done') : !open && t('map.stage.locked'),
        ]
          .filter(Boolean)
          .join(' · ');
        const showBuddy = state === 'current';
        return (
          <div className="row" style={{ '--o': stageOffset(i) } as CSSProperties} key={n}>
            <button
              type="button"
              className={['node', state === 'done' ? 'done' : open ? 'cur' : 'lock', shaking === n && 'shake']
                .filter(Boolean)
                .join(' ')}
              aria-label={label}
              onClick={() => {
                if (open) {
                  void navigate(stagePath(unitId, n));
                  return;
                }
                setShaking(n);
                toast.show(t('map.stage.lockedToast'));
              }}
              onAnimationEnd={() => {
                setShaking(null);
              }}
            >
              {state === 'current' && <span className="go">{t('map.stage.start')}</span>}
              <span className="disc">
                {!open ? <LockIcon /> : state === 'done' ? <DoneIcon /> : <PlayIcon />}
              </span>
            </button>
            <span className={open ? 'lab' : 'lab lockd'} {...contentLang}>
              <b>
                {n}. {stage.name}
              </b>
              <small>
                {stage.goal} · {stage.game}
              </small>
              {xp !== undefined && (
                <span className="x" dir="ltr">
                  +{xp} XP
                </span>
              )}
            </span>
            {showBuddy && (
              <span className={stageOffset(i) >= 30 ? 'buddy side' : 'buddy'}>
                <span className="mascot qbm">
                  <QueenB look={look} expression="happy" />
                </span>
                <span className="say">{lines.mapLines[i]}</span>
              </span>
            )}
          </div>
        );
      })}
      <div className="row" style={{ '--o': stageOffset(STAGE_COUNT) } as CSSProperties}>
        <button
          type="button"
          className={['node', certificateOpen ? 'cur' : 'lock', shaking === CERTIFICATE_STOP && 'shake']
            .filter(Boolean)
            .join(' ')}
          aria-label={
            certificateOpen
              ? t('app.certificate.name')
              : `${t('app.certificate.name')} · ${t('map.stage.locked')}`
          }
          onClick={() => {
            if (certificateOpen) {
              void navigate(certificatePath(unitId));
              return;
            }
            setShaking(CERTIFICATE_STOP);
            toast.show(t('app.certificate.locked'));
          }}
          onAnimationEnd={() => {
            setShaking(null);
          }}
        >
          <span className="disc">{certificateOpen ? <CupIcon /> : <LockIcon />}</span>
        </button>
        <span className={certificateOpen ? 'lab' : 'lab lockd'}>
          <b>{t('app.certificate.name')}</b>
        </span>
        {finished && (
          <span className={stageOffset(STAGE_COUNT) >= 30 ? 'buddy side' : 'buddy'}>
            <span className="mascot qbm">
              <QueenB look={look} expression="joy" />
            </span>
            <span className="say">{lines.unitFinished}</span>
          </span>
        )}
      </div>
    </div>
  );
}
