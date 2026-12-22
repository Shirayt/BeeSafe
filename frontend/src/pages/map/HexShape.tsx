import type { ReactNode } from 'react';
import { HEX_HEIGHT, HEX_PATH, HEX_WIDTH } from './hexagon.ts';

/**
 * One cell of the home page's honeycomb. The page's sheet colours it (.hex-base). It stretches with its box, so a
 * cell with a longer text stays a hexagon. A drawing only: what it shows is said in words next to it
 */
export function HexShape({ className = 'hex', children }: { className?: string; children?: ReactNode }) {
  return (
    <svg
      className={className}
      viewBox={`0 0 ${String(HEX_WIDTH)} ${String(HEX_HEIGHT)}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path className="hex-base" d={HEX_PATH} />
      {children}
    </svg>
  );
}
