/* The honeycomb of stage 1: the cells that count the links found, the small cell that marks a link, and the burst
   of honey when the case is solved. Drawings only: what they show is said in words next to them */
import { m, useReducedMotion } from 'motion/react';
import { SOFT } from './motion.ts';

/** A cell with its points up and down, in a 40 × 46 box */
const HEX = 'M20 2.5 37 12.25v21.5L20 43.5 3 33.75v-21.5z';
const CHECK = 'M12.5 23.5l5 5 10-10.5';

/** One cell of the honeycomb: empty, or filled with honey and a check, which plays when it fills */
function Cell({ on }: { on: boolean }) {
  return (
    <svg className={on ? 'cell on' : 'cell'} viewBox="0 0 40 46" aria-hidden="true">
      <path className="cell-base" d={HEX} />
      {on && (
        <>
          <m.path
            className="cell-fill"
            d={HEX}
            initial={{ scale: 0.35, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={SOFT}
          />
          <m.path
            className="cell-check"
            d={CHECK}
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ delay: 0.14, duration: 0.28 }}
          />
        </>
      )}
    </svg>
  );
}

/** The links found as cells of a honeycomb, one for each link needed; more links than that keep them full */
export function HoneycombProgress({ found, total }: { found: number; total: number }) {
  return (
    <span className="comb" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        // A cell is a place in the count, not a thing of its own
        <Cell key={i} on={i < found} />
      ))}
    </span>
  );
}

/** A small cell with a check: a link found, on its card and in the list of links */
export function HexCheck({ className = 'hex-check' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 46" aria-hidden="true">
      <path className="cell-fill" d={HEX} />
      <path className="cell-check" d={CHECK} />
    </svg>
  );
}

/** The mark between the two places of a link: two cells joined */
export function LinkMark({ className = 'link-mark' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 60 46" aria-hidden="true">
      <path className="cell-base" d={HEX} />
      <path className="cell-base" d={HEX} transform="translate(20 0)" />
      <path className="link-mark-line" d="M14 23h32" />
    </svg>
  );
}

/* Where each piece of the burst flies to, around the middle: fixed, so the burst is the same every time */
const BURST = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * Math.PI * 2;
  const reach = i % 2 ? 120 : 84;
  return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach * 0.7, size: i % 3 ? 14 : 20 };
});

/** Small golden cells that fly out once from the middle, as the case is solved; none for less motion */
export function HoneyBurst() {
  const reduced = useReducedMotion();
  if (reduced) return null;
  return (
    <span className="burst" aria-hidden="true">
      {BURST.map(({ x, y, size }) => (
        <m.svg
          key={`${String(x)},${String(y)}`}
          viewBox="0 0 40 46"
          width={size}
          height={size}
          initial={{ x: 0, y: 0, scale: 0.4, opacity: 0 }}
          animate={{ x, y, scale: 1, opacity: [0, 1, 1, 0] }}
          transition={{ duration: 1.3, ease: 'easeOut', times: [0, 0.15, 0.7, 1] }}
        >
          <path className="cell-fill" d={HEX} />
        </m.svg>
      ))}
    </span>
  );
}

/* A cell's place in the mission's honeycomb: cells side by side, and the second row half a cell along, under them */
const CELL_STEP = { x: 34, y: 31.25 };

/**
 * The mission on the opening screen: a small honeycomb with a cell for each link of the case, the links needed filled
 * with honey and a check, the rest pale with a question mark. It shows the goal, not the player's progress
 */
export function MissionComb({ needed, total }: { needed: number; total: number }) {
  const perRow = Math.ceil(total / 2);
  const rows = total > perRow ? 2 : 1;
  const width = perRow * CELL_STEP.x + (rows > 1 ? CELL_STEP.x / 2 : 0) + 6;
  const height = 46 + (rows - 1) * CELL_STEP.y;
  return (
    <svg className="mission-comb" viewBox={`0 0 ${String(width)} ${String(height)}`} aria-hidden="true">
      {Array.from({ length: total }, (_, i) => {
        const row = i < perRow ? 0 : 1;
        const x = (i - row * perRow) * CELL_STEP.x + row * (CELL_STEP.x / 2);
        const on = i < needed;
        return (
          // A cell is a place in the goal, not a thing of its own
          <g key={i} transform={`translate(${String(x)} ${String(row * CELL_STEP.y)})`}>
            <path className={on ? 'cell-fill' : 'cell-base'} d={HEX} />
            {on ? (
              <path className="cell-check" d={CHECK} />
            ) : (
              <text className="cell-ask" x="20" y="29.5" textAnchor="middle">
                ?
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
