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
