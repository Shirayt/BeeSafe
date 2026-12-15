import { BLOOMS } from './swarm-game.ts';

/**
 * The garden behind the arena: the sun, the clouds, the hills and the flowers (stage-4.html), drawn in HTML and
 * SVG under the canvas
 */
export function Garden({ open }: { open: number }) {
  return (
    <>
      <div className="garden-sun" aria-hidden="true" />
      <svg className="garden" viewBox="0 0 1000 700" preserveAspectRatio="none" aria-hidden="true">
        <path
          className="cloud"
          d="M66 184 Q61 169 79 168 Q86 146 110 155 Q126 145 138 165 Q160 164 160 180 Q160 189 146 189 H79 Q67 189 66 184ZM790 130 Q787 119 803 118 Q808 103 825 109 Q838 102 846 117 Q862 117 863 128 Q863 135 852 135 H802 Q791 135 790 130Z"
        />
        <g className="sparkle">
          <circle cx="267" cy="157" r="3" />
          <circle cx="723" cy="212" r="3" />
          <circle cx="915" cy="285" r="4" />
          <circle cx="78" cy="350" r="3" />
          <path d="M820 331l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" />
        </g>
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
