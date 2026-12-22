import { m } from 'motion/react';
import { useId, type ReactNode } from 'react';
import type { useLangAttributes } from '../../i18n/lang-attributes.ts';
import { HEX_PATH } from './hexagon.ts';
import { HexShape } from './HexShape.tsx';
import type { StageState } from './units-on-map.ts';

/* A stage just finished fills with honey first, and only then the next one opens */
const FILL = { duration: 0.9, delay: 0.35, ease: [0.3, 0.7, 0.2, 1] } as const;
const OPEN = { duration: 0.6, delay: 1.2, ease: 'easeOut' } as const;

/* The state's class: a stage opened by the demo switch looks open, without the glow of the one that is next */
const STATE_CLASS: Record<StageState, string> = {
  done: 'done',
  current: 'cur',
  open: 'cur is-quiet',
  locked: 'lock',
};

export interface StageCellProps {
  state: StageState;
  /** Finished since the map was last seen: the honey rises in it */
  justDone?: boolean;
  /** Opened since the map was last seen: the grey of the lock fades away */
  justOpened?: boolean;
  shaking: boolean;
  onShakeEnd: () => void;
  onClick: () => void;
  /** Its whole name for a screen reader, with the state */
  label: string;
  icon: ReactNode;
  title: string;
  /** What the stage is about, and its game: a line each */
  detail?: readonly [goal: string, game: string];
  /** The lock, the way in or the check, in the bottom of the cell */
  status: ReactNode;
  /** The language of the title and the detail, when it is not the page's */
  textLang?: ReturnType<typeof useLangAttributes>;
}

/** A stop of the path, as a cell of honeycomb: a stage or the certificate. Its look follows its state only */
export function StageCell({
  state,
  justDone = false,
  justOpened = false,
  shaking,
  onShakeEnd,
  onClick,
  label,
  icon,
  title,
  detail,
  status,
  textLang,
}: StageCellProps) {
  const id = useId();
  const done = state === 'done';
  return (
    <button
      type="button"
      className={['node', STATE_CLASS[state], shaking && 'shake'].filter(Boolean).join(' ')}
      aria-label={label}
      aria-describedby={detail ? `${id}-detail` : undefined}
      onClick={onClick}
      onAnimationEnd={onShakeEnd}
    >
      {state === 'current' && <span className="glow" aria-hidden="true" />}
      <HexShape>
        {done && (
          <>
            <clipPath id={`${id}-clip`}>
              <path d={HEX_PATH} />
            </clipPath>
            <g clipPath={`url(#${id}-clip)`}>
              <m.path
                className="hex-honey"
                d="M0 40C34 24 62 24 100 38S168 52 200 34V226H0Z"
                initial={justDone ? { y: 200 } : false}
                animate={{ y: 0 }}
                transition={FILL}
              />
              <path className="hex-shine" d="M19 66V82" />
            </g>
          </>
        )}
        {justOpened && (
          <m.path
            className="hex-veil"
            d={HEX_PATH}
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={OPEN}
          />
        )}
        <path className="hex-edge" d={HEX_PATH} />
      </HexShape>
      <span className="cell-text">
        <span className="disc">{icon}</span>
        <b {...textLang}>{title}</b>
        {detail && (
          <small id={`${id}-detail`} {...textLang}>
            <span>{detail[0]}</span> <span>{detail[1]}</span>
          </small>
        )}
        <span className="state">{status}</span>
      </span>
    </button>
  );
}
