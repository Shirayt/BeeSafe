export const HEX_WIDTH = 200;
export const HEX_HEIGHT = 226;
/* Room for the border, and how far from each corner the rounding starts */
const EDGE = 4;
const ROUND = 24;

/** A hexagon with its points up and down and soft corners, in a HEX_WIDTH × HEX_HEIGHT box */
function roundedHexagon(): string {
  const quarter = HEX_HEIGHT / 4;
  const corners = [
    [HEX_WIDTH / 2, EDGE],
    [HEX_WIDTH - EDGE, quarter],
    [HEX_WIDTH - EDGE, HEX_HEIGHT - quarter],
    [HEX_WIDTH / 2, HEX_HEIGHT - EDGE],
    [EDGE, HEX_HEIGHT - quarter],
    [EDGE, quarter],
  ] as const;
  const towards = (from: readonly [number, number], to: readonly [number, number]) => {
    const share = ROUND / Math.hypot(to[0] - from[0], to[1] - from[1]);
    return `${(from[0] + (to[0] - from[0]) * share).toFixed(1)} ${(from[1] + (to[1] - from[1]) * share).toFixed(1)}`;
  };
  const parts = corners.map((corner, i) => {
    const before = corners.at(i - 1) ?? corner;
    const after = corners[(i + 1) % corners.length] ?? corner;
    return `${towards(corner, before)}Q${String(corner[0])} ${String(corner[1])} ${towards(corner, after)}`;
  });
  return `M${parts.join('L')}Z`;
}

export const HEX_PATH = roundedHexagon();

/** Honey in a cell: a soft wave on top, and full below it. At y 0 its wave is near the cell's top */
export const HONEY_WAVE = 'M0 40C34 24 62 24 100 38S168 52 200 34V226H0Z';

/* Where its wave lies: between about 28 and 46 in the cell, in the middle at 37 */
const WAVE_LOW = 28;
const WAVE_HIGH = 46;
const WAVE_MIDDLE = 37;

/** How far the honey moves down for a cell `share` full (0–1): empty, it is all below the cell; full, its wave is
    over the top point */
export const honeyDrop = (share: number): number =>
  (HEX_HEIGHT - WAVE_LOW) * (1 - share) - (WAVE_HIGH - EDGE) * share;

/** The part of the cell's height above the honey's surface, in % (0–100), for what is drawn over the honey */
export const honeyTop = (share: number): number =>
  Math.min(100, Math.max(0, ((WAVE_MIDDLE + honeyDrop(share)) / HEX_HEIGHT) * 100));
