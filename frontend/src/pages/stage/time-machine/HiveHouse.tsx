/* QueenB's hive as the time machine: the straw rings, the honey on the roof and the cloud it all stands on. The
   screen is its door (time-machine.css). Decorations only, hidden from screen readers */

/** How many rings of straw the hive is built of; each one's width is in the stylesheet */
const RINGS = 8;

export function HiveHouse() {
  return (
    <div className="hive" aria-hidden="true">
      <svg className="hive-cloud" viewBox="0 0 680 90" preserveAspectRatio="none">
        <path d="M40 88C6 88 4 48 40 46 44 20 92 14 112 34 134 6 196 8 214 32 246 4 318 4 342 28 374 4 440 6 462 32 486 10 548 12 562 36 594 18 640 28 642 50 676 54 674 88 640 88Z" />
      </svg>
      <div className="hive-rings">
        {Array.from({ length: RINGS }, (_, index) => (
          <span key={index} />
        ))}
      </div>
      {/* The honey is the one of QueenB's house on the home page (map/QueenHouse.tsx) */}
      <svg className="hive-roof" viewBox="36 2 88 64">
        <path
          className="hive-honey"
          d="M55 16C55 3 105 3 105 16 113 18 121 24 121 34 121 44 112 44 111 36 110 31 104 32 104 38 104 58 93 58 92 42 91 34 84 35 84 41 84 48 76 48 75 41 74 34 67 35 67 45 66 64 54 62 54 46 54 36 49 34 48 38 46 46 39 43 39 34 39 24 47 18 55 16Z"
        />
        <path className="hive-shine" d="M50 24C53 20 57 19 60 19M44 30v5" />
      </svg>
    </div>
  );
}
