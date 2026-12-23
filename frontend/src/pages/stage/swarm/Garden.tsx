import { BLOOMS } from './swarm-game.ts';

interface SkyPart {
  id: string;
  kind: 'cloud' | 'sparkle';
  /** Its middle, in percent of the arena */
  left: number;
  top: number;
  viewBox: string;
  path: string;
}

const DOT = 'M0-4a4 4 0 1 0 0 8a4 4 0 1 0 0-8Z';

/** The clouds and the sparkles. Each is a drawing of its own: the hills stretch with the arena, and these must not */
const SKY: readonly SkyPart[] = [
  {
    id: 'cloud-near',
    kind: 'cloud',
    left: 11,
    top: 24,
    viewBox: '61 146 100 44',
    path: 'M66 184Q61 169 79 168Q86 146 110 155Q126 145 138 165Q160 164 160 180Q160 189 146 189H79Q67 189 66 184Z',
  },
  {
    id: 'cloud-far',
    kind: 'cloud',
    left: 82.5,
    top: 17,
    viewBox: '776 96 100 44',
    path: 'M790 130Q787 119 803 118Q808 103 825 109Q838 102 846 117Q862 117 863 128Q863 135 852 135H802Q791 135 790 130Z',
  },
  { id: 'dot-1', kind: 'sparkle', left: 26.7, top: 22.4, viewBox: '-12 -12 24 24', path: DOT },
  { id: 'dot-2', kind: 'sparkle', left: 72.3, top: 30.3, viewBox: '-12 -12 24 24', path: DOT },
  { id: 'dot-3', kind: 'sparkle', left: 91.5, top: 40.7, viewBox: '-10 -10 20 20', path: DOT },
  { id: 'dot-4', kind: 'sparkle', left: 7.8, top: 50, viewBox: '-12 -12 24 24', path: DOT },
  {
    id: 'star',
    kind: 'sparkle',
    left: 82,
    top: 48.9,
    viewBox: '-12 -12 24 24',
    path: 'M0-11L3-3L11 0L3 3L0 11L-3 3L-11 0L-3-3Z',
  },
];

/**
 * The garden behind the arena: the sun, the clouds, the hills and the flowers, drawn in HTML and
 * SVG under the canvas
 */
export function Garden({ open }: { open: number }) {
  return (
    <>
      <div className="garden-sun" aria-hidden="true" />
      {SKY.map(({ id, kind, left, top, viewBox, path }) => (
        <svg
          key={id}
          className={`sky ${kind}`}
          style={{ left: `${String(left)}%`, top: `${String(top)}%` }}
          viewBox={viewBox}
          aria-hidden="true"
        >
          <path d={path} />
        </svg>
      ))}
      <svg className="garden" viewBox="0 0 1000 700" preserveAspectRatio="none" aria-hidden="true">
        <path
          className="far"
          d="M0 575 Q130 505 260 568 Q400 630 520 554 Q675 479 810 552 Q910 601 1000 542 V700 H0Z"
        />
        <path className="near" d="M0 627 Q155 570 295 646 Q460 690 600 626 Q790 555 1000 636 V700 H0Z" />
        <path
          className="leaf"
          d="M0 700V611 Q38 626 54 682 Q44 634 75 610 Q80 666 62 700ZM1000 700V599 Q961 621 951 680 Q951 635 923 616 Q921 664 938 700Z"
        />
        <defs>
          <g id="gardenFlower">
            <path
              d="M0 0 Q4-25 0-48 M0-18 Q-16-29-20-20 Q-14-10 0-12 M0-28 Q15-38 19-28 Q14-20 1-22"
              fill="none"
              stroke="var(--leaf)"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <g fill="#F8AFBD">
              <circle cx="-10" cy="-49" r="9" />
              <circle cx="10" cy="-49" r="9" />
              <circle cy="-59" r="9" />
              <circle cy="-39" r="9" />
            </g>
            <circle cy="-49" r="7" fill="#FFD95A" />
          </g>
        </defs>
      </svg>
      <div className="blooms" aria-hidden="true">
        {Array.from({ length: BLOOMS }, (_, i) => (
          <svg key={i} className={i < open ? 'bloom on' : 'bloom'} viewBox="-25 -70 50 72">
            <use href="#gardenFlower" />
          </svg>
        ))}
      </div>
    </>
  );
}
