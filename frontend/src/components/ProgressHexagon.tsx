import { useId } from 'react';

const HEXAGON = 'M18 2 34 11v18L18 38 2 29V11z';

export interface ProgressHexagonProps {
  /** How much is done, out of `total` */
  value: number;
  total: number;
  /** On a dark surface the outline is white, else the color of the text */
  onDark?: boolean;
  /** What it shows, for a screen reader. Without it the hexagon is hidden: the text next to it says the same */
  label?: string;
  className?: string;
}

/** A honey cell filled from the bottom to value/total of its height. Only for progress, never as decoration */
export function ProgressHexagon({ value, total, onDark = false, label, className }: ProgressHexagonProps) {
  const clipId = useId();
  const share = total > 0 ? Math.min(Math.max(value / total, 0), 1) : 0;
  /* From the hexagon's bottom (38) up to its top (2) */
  const top = 38 - 36 * share;
  return (
    <svg
      viewBox="0 0 36 40"
      className={className}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      <clipPath id={clipId}>
        <path d={HEXAGON} />
      </clipPath>
      <path d={HEXAGON} className="tw:fill-rule" />
      <rect x="0" y={top} width="36" height={38 - top} clipPath={`url(#${clipId})`} className="tw:fill-yel" />
      <path
        d={HEXAGON}
        fill="none"
        strokeWidth="1.5"
        className={onDark ? 'tw:stroke-white' : 'tw:stroke-ink'}
      />
    </svg>
  );
}
