/* The sky and the honey around the home page and the teacher pages (styles/sky.css). Decorations only, all hidden
   from screen readers */

export function Cloud({ className = '' }: { className?: string }) {
  return (
    <svg className={`cloud ${className}`} viewBox="0 0 120 56" aria-hidden="true">
      <path d="M22 54a18 18 0 0 1-2-36A24 24 0 0 1 64 12a18 18 0 0 1 30 12 15 15 0 0 1 4 30z" />
    </svg>
  );
}

/** The clouds behind the whole page, which stay in place while it scrolls */
export function Sky() {
  return (
    <div className="sky" aria-hidden="true">
      <Cloud className="c1" />
      <Cloud className="c2" />
      <Cloud className="c3" />
      <Cloud className="c4" />
      <Cloud className="c5" />
    </div>
  );
}

/** Honey running down the corner of a card: the unit's on the map, the class panel on the teacher's home */
export function HoneyDrip() {
  return (
    <svg className="drip" viewBox="0 0 210 104" aria-hidden="true">
      <path
        className="drip-honey"
        d="M0 0H210C207 13 197 17 186 17 172 17 171 38 159 38 147 38 149 22 137 22 123 22 127 60 113 60 99 60 103 28 89 28 75 28 80 92 64 92 48 92 53 42 39 42 28 42 31 68 18 68 8 68 5 60 0 56Z"
      />
      <path className="drip-shine" d="M12 12H92M108 12h12M64 48v26M113 36v10M18 48v6" />
    </svg>
  );
}
