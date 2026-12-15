import { useEffect, useEffectEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';

/* The last seconds are shown in red */
const LOW_SECONDS = 10;

/**
 * ready: not started (the peek), full · running: until `deadline`, on performance.now()'s scale · up: the time is
 * up, empty · off: the game goes on without a clock
 */
export type ClockState = { status: 'ready' | 'up' | 'off' } | { status: 'running'; deadline: number };

export interface ClockProps {
  /** The level's seconds */
  seconds: number;
  clock: ClockState;
  onTimeUp: () => void;
}

/** The time left, redrawn on each frame while the clock runs; stops itself when the time is up */
function useTimeLeft(deadline: number | null, onTimeUp: () => void): number | null {
  const [now, setNow] = useState(() => performance.now());
  const timeUp = useEffectEvent(onTimeUp);
  useEffect(() => {
    if (deadline === null) return;
    let frame = 0;
    const tick = () => {
      /* The clock of the deadline (performance.now), not the frame's timestamp, so both are on one scale */
      const time = performance.now();
      setNow(time);
      if (time >= deadline) timeUp();
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [deadline]);
  return deadline === null ? null : Math.max(0, deadline - now);
}

/** The seconds left and their bar (#secs and #clock in the old page's hud); without a clock, ∞ and an empty bar */
export function Clock({ seconds, clock, onTimeUp }: ClockProps) {
  const { t } = useTranslation();
  const msLeft = useTimeLeft(clock.status === 'running' ? clock.deadline : null, onTimeUp);
  const total = seconds * 1000;
  const off = clock.status === 'off';
  /* Before its first frame the clock has the time of an earlier one: never more than the level's time */
  const left = clock.status === 'ready' ? total : Math.min(total, msLeft ?? 0);
  const secondsLeft = Math.ceil(left / 1000);
  return (
    <>
      <span className="secs" id="secs" dir="ltr">
        {off ? '∞' : secondsLeft}
      </span>
      <div
        className={secondsLeft <= LOW_SECONDS ? 'clock low' : 'clock'}
        id="clock"
        role="progressbar"
        aria-label={t('stage5.hud.timeLeft')}
        aria-valuemin={0}
        aria-valuemax={seconds}
        {...(off ? { 'aria-valuetext': t('stage5.hud.noClock') } : { 'aria-valuenow': secondsLeft })}
      >
        <i id="clockFill" style={{ transform: `scaleX(${String(left / total)})` }} />
      </div>
    </>
  );
}
