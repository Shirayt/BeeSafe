/*
 * The parts of the time machine around its screen. The machine is QueenB's hive (HiveHouse.tsx), and each part tells
 * something about the game.
 * - The photo from the future, the hive's round window: QueenB in the rain, and the sky clears with every sign caught.
 * - The dial of time, the knob beside the door: its needle shows the day, and at the end the player turns it back to
 *   send the signs to the past.
 * - The jar of honey: it fills with every sign caught.
 */
import {
  memo,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { useTranslation } from 'react-i18next';
import { QueenB } from '../../../queenb/QueenB.tsx';
import type { Expression } from '../../../queenb/drawing.ts';
import { useBee } from '../../../queenb/use-bee.ts';
import { useSound } from '../../../sound/sound-context.ts';

/** The part of the circle the dial's days are spread on, in degrees: from -ARC/2 (the past) to +ARC/2 (the last day) */
const ARC = 240;
/** The arrow round the dial that shows the way back: its radius in the face's box of 100 */
const HINT_R = 47;

/** A point on the dial's circle, `degrees` clockwise from the top, in a box of 100 with its center at 50,50 */
function onCircle(degrees: number, radius: number): string {
  const radians = (degrees * Math.PI) / 180;
  return `${(50 + radius * Math.sin(radians)).toFixed(2)} ${(50 - radius * Math.cos(radians)).toFixed(2)}`;
}

/** The arc from the needle back to the past, counterclockwise: the way the dial turns */
function backArc(from: number, to: number): string {
  const large = from - to > 180 ? 1 : 0;
  return `M ${onCircle(from, HINT_R)} A ${String(HINT_R)} ${String(HINT_R)} 0 ${String(large)} 0 ${onCircle(to, HINT_R)}`;
}

/** A short beat on "the past" before the machine sends, so the player sees where the needle stopped */
const SEND_AFTER_MS = 600;

/** How much the sky has cleared, 0 to 1, and QueenB's face in the photo */
function photoMood(caught: number, total: number, done: boolean): { clear: number; face: Expression } {
  if (done) return { clear: 1, face: 'joy' };
  const clear = total ? caught / total : 0;
  const face: Expression = clear < 0.3 ? 'sad' : clear < 0.7 ? 'think' : 'happy';
  return { clear, face };
}

export const FuturePhoto = memo(function FuturePhoto({
  caught,
  total,
  done,
}: {
  caught: number;
  total: number;
  done: boolean;
}) {
  const { t } = useTranslation();
  const { look } = useBee();
  const { clear, face } = photoMood(caught, total, done);
  return (
    <figure className="part photo" style={{ '--clear': clear } as CSSProperties}>
      <div className="photo-sky" aria-hidden="true">
        <span className="sun" />
        <span className="rain" />
        <QueenB look={look} expression={face} still decorative />
      </div>
      <figcaption>{t('timeMachine.parts.photo')}</figcaption>
    </figure>
  );
});

/** The honey in the jar, in the drawing's units: its lowest point and how high a full jar goes */
const JAR_BOTTOM = 90;
const JAR_DEPTH = 62;

/** The jar of honey: it fills with every sign caught */
export const SignJar = memo(function SignJar({ caught, total }: { caught: number; total: number }) {
  const { t } = useTranslation();
  const full = total ? caught / total : 0;
  return (
    <figure className="part jar">
      <div className="jar-glass">
        <svg viewBox="0 0 80 96" aria-hidden="true">
          <clipPath id="jarInside">
            <rect x="8" y="20" width="64" height="70" rx="16" />
          </clipPath>
          <rect className="jar-back" x="6" y="18" width="68" height="74" rx="18" />
          <g clipPath="url(#jarInside)">
            <path
              className="jar-honey"
              style={{ translate: `0 ${String(JAR_BOTTOM - full * JAR_DEPTH)}px` }}
              d="M0 0C10 -5 20 -5 30 0S50 5 60 0 74 -4 80 0V96H0Z"
            />
          </g>
          <rect className="jar-edge" x="6" y="18" width="68" height="74" rx="18" />
          <path className="jar-shine" d="M16 34v24" />
          <rect className="jar-lid" x="10" y="6" width="60" height="15" rx="6" />
        </svg>
        {/* The key changes with each sign, so the number pops again */}
        <span key={caught} id="lamps" dir="ltr">
          {caught}/{total}
        </span>
      </div>
      <figcaption>{t('timeMachine.parts.caught')}</figcaption>
    </figure>
  );
});

interface DialProps {
  /** The days of the week, in order: a notch for each, and one more before them for the past */
  days: readonly string[];
  /** The day now, while the dial only shows: -1 for none (the first day is shown) */
  current: number;
  /** The signs are in the past: the needle stays there */
  inPast: boolean;
  /** The player turns the dial back, and reaching the past sends the signs */
  active: boolean;
  onPast: () => void;
  /* The tour speaks of the dial now */
  spot?: boolean;
}

/**
 * The dial of time. Position 0 is the past and position n is the last day. While it only shows the day it is a
 * picture (the clock on the screen says the same for a screen reader); when it is active it is a slider, turned by
 * dragging round, by the arrow keys, or by the back button beside it
 */
export const TimeDial = memo(function TimeDial({
  days,
  current,
  inPast,
  active,
  onPast,
  spot = false,
}: DialProps) {
  const { t } = useTranslation();
  const sound = useSound();
  const last = days.length;
  const [turned, setTurned] = useState(last);
  /* Until the player first turns it, a hand shows how, and the knob leans back now and then */
  const [touched, setTouched] = useState(false);
  const [dragging, setDragging] = useState(false);
  const position = active ? turned : inPast ? 0 : Math.max(0, current) + 1;
  const step = ARC / Math.max(1, last);
  const angle = -ARC / 2 + position * step;
  const label = position === 0 ? t('timeMachine.parts.past') : (days[position - 1] ?? '');

  /* On the past, the signs go: once */
  const sentRef = useRef(false);
  useEffect(() => {
    if (!active) {
      sentRef.current = false;
      return;
    }
    if (turned !== 0 || sentRef.current) return;
    sentRef.current = true;
    const timer = setTimeout(onPast, SEND_AFTER_MS);
    return () => {
      clearTimeout(timer);
      sentRef.current = false;
    };
  }, [active, turned, onPast]);

  /* A notch clicks as the dial turns */
  const turn = (by: number) => {
    const next = Math.min(last, Math.max(0, turned + by));
    if (next === turned) return;
    sound.tone(next === 0 ? 660 : 1200, next === 0 ? 0.2 : 0.03, next === 0 ? 'triangle' : 'square', 0.05);
    setTouched(true);
    setTurned(next);
  };

  /* Dragging round: the angle the pointer went, summed, turns a notch every `step` degrees */
  const dragRef = useRef<{ angle: number; sum: number } | null>(null);
  const pointerAngle = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return (
      (Math.atan2(event.clientY - (box.top + box.height / 2), event.clientX - (box.left + box.width / 2)) *
        180) /
      Math.PI
    );
  };
  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (!active) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { angle: pointerAngle(event), sum: 0 };
    setDragging(true);
    setTouched(true);
  };
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const now = pointerAngle(event);
    /* The shorter way round, so crossing ±180° is not a jump */
    drag.sum += ((now - drag.angle + 540) % 360) - 180;
    drag.angle = now;
    /* Summed first: the turns of one move are one step of the dial's state */
    let by = 0;
    while (drag.sum <= -step) {
      drag.sum += step;
      by--;
    }
    while (drag.sum >= step) {
      drag.sum -= step;
      by++;
    }
    if (by) turn(by);
  };
  const onPointerUp = () => {
    dragRef.current = null;
    setDragging(false);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const by: Record<string, number> = {
      ArrowLeft: -1,
      ArrowDown: -1,
      ArrowRight: 1,
      ArrowUp: 1,
      Home: -last,
      End: last,
    };
    const move = by[event.key];
    if (move === undefined) return;
    event.preventDefault();
    turn(move);
  };

  return (
    <figure
      className="part dial"
      data-active={active}
      data-spot={spot}
      data-touched={touched}
      data-arrived={active && turned === 0}
    >
      <div
        className="dial-face"
        data-dragging={dragging}
        {...(active
          ? {
              role: 'slider',
              tabIndex: 0,
              'aria-label': t('timeMachine.parts.dial'),
              'aria-valuemin': 0,
              'aria-valuemax': last,
              'aria-valuenow': position,
              'aria-valuetext': label,
              onKeyDown,
              onPointerDown,
              onPointerMove,
              onPointerUp,
              onPointerCancel: onPointerUp,
            }
          : { 'aria-hidden': true })}
      >
        {active && turned > 0 && (
          /* The way back: an arrow from the needle to the past, its dashes running that way */
          <svg className="dial-way" viewBox="0 0 100 100" aria-hidden="true">
            <defs>
              <marker
                id="dialWayHead"
                viewBox="0 0 10 10"
                refX="5"
                refY="5"
                markerWidth="4"
                markerHeight="4"
                orient="auto"
              >
                <path d="M0 0 L10 5 L0 10 z" />
              </marker>
            </defs>
            <path className="dial-way-line" d={backArc(angle, -ARC / 2)} markerEnd="url(#dialWayHead)" />
          </svg>
        )}
        {active && !touched && (
          /* A hand that turns the dial back, to show how; gone once the player turns it */
          <span
            className="dial-hand"
            aria-hidden="true"
            style={{ '--from': `${String(angle)}deg`, '--to': `${String(-ARC / 2)}deg` } as CSSProperties}
          >
            <span>👆</span>
          </span>
        )}
        {Array.from({ length: last + 1 }, (_, index) => (
          <span
            key={index}
            className="notch"
            data-past={index === 0}
            data-gone={active && index > turned}
            style={{ rotate: `${String(-ARC / 2 + index * step)}deg` }}
          />
        ))}
        <span className="knob" style={{ rotate: `${String(angle)}deg` }}>
          <span className="needle" />
          <span className="grip" />
        </span>
      </div>
      {/* A new key on each notch, so the day's pill pops again */}
      <span key={position} className="dial-day" aria-hidden="true">
        {label}
      </span>
      <figcaption>{t('timeMachine.parts.dial')}</figcaption>
      {active && (
        <button
          type="button"
          className="btn back"
          onClick={() => {
            turn(-1);
          }}
        >
          {t('timeMachine.parts.back')}
        </button>
      )}
    </figure>
  );
});
